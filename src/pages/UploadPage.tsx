import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { FileManager } from '../utils/FileManager'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Alert, AlertDescription } from '../components/ui/alert'
import { 
  Upload, 
  Play,
  AlertCircle
} from 'lucide-react'
import type { ImageData } from '../types'

const UploadPage = () => {
  const navigate = useNavigate()
  const { 
    files, 
    addFiles, 
    setCurrentStep,
    setProcessedImages,
    setScoreSummary
  } = useAppStore()
  const [errors, setErrors] = useState<string[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [baseScore, setBaseScore] = useState(1)

  // 支持的文件格式
  const supportedFormats = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  const maxFileSize = 10 * 1024 * 1024 // 10MB

  // 验证文件
  const validateFile = (file: File): string | null => {
    if (!supportedFormats.includes(file.type)) {
      return `文件 ${file.name} 格式不支持，请上传 JPG、PNG 或 WebP 格式的图片`
    }
    if (file.size > maxFileSize) {
      return `文件 ${file.name} 大小超过 10MB 限制`
    }
    return null
  }

  // 处理文件上传
  const handleFiles = useCallback(async (fileList: FileList) => {
    setIsUploading(true)
    setErrors([])
    
    const newErrors: string[] = []
    const validFiles: File[] = []
    
    // 验证所有文件
    Array.from(fileList).forEach(file => {
      const validation = FileManager.validateFile(file)
      if (!validation.isValid) {
        newErrors.push(...validation.errors)
      } else {
        validFiles.push(file)
      }
    })
    
    if (newErrors.length > 0) {
      setErrors(newErrors)
      setIsUploading(false)
      return
    }
    
    // 处理有效文件
    const imageDataList: ImageData[] = []
    
    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i]
      
      try {
        // 创建图片预览 URL
        const imageUrl = URL.createObjectURL(file)
        
        // 获取图片尺寸
        const img = new Image()
        await new Promise((resolve, reject) => {
          img.onload = resolve
          img.onerror = reject
          img.src = imageUrl
        })
        
        const imageData: ImageData = {
          id: `img_${Date.now()}_${i}`,
          file,
          fileName: file.name,
          preview: imageUrl,
          width: img.naturalWidth,
          height: img.naturalHeight,
          size: file.size,
          score: baseScore, // 使用基础分数
          index: files.length + i + 1,
          annotated: false,
          uploadTime: new Date()
        }
        
        imageDataList.push(imageData)
        
      } catch (error) {
        newErrors.push(`处理文件 ${file.name} 时出错`)
      }
    }
    
    if (imageDataList.length > 0) {
      addFiles(imageDataList)
    }
    
    if (newErrors.length > 0) {
      setErrors(newErrors)
    }
    
    setIsUploading(false)
  }, [files.length, addFiles, baseScore])



  // 文件选择处理
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files)
    }
  }

  // 触发文件选择
  const triggerFileSelect = () => {
    const input = document.getElementById('file-input') as HTMLInputElement
    if (input) {
      input.click()
    }
  }

  // 开始拼接
  const handleStartStitching = async () => {
    if (files.length === 0) {
      setErrors(['请先上传图片'])
      return
    }
    
    setIsUploading(true)
    setErrors([])
    
    try {
      // 导入ImageProcessor
      const { ImageProcessor } = await import('../utils/ImageProcessor')
      
      // 创建拼接配置
      const config = {
        mode: 'auto' as const,
        gridSize: 3,
        spacing: 10,
        backgroundColor: '#ffffff',
        maxWidth: 1200,
        showImageNumbers: true,
        showScoreSummary: true,
        scoreSummaryPosition: 'bottom' as const,
        autoScoreConfig: {
          mode: 'uniform' as const,
          baseScore: baseScore,
          increment: 0
        }
      }
      
      // 创建图片处理器
      const processor = new ImageProcessor(undefined, baseScore)
      
      // 执行图片拼接
      const processedImages = await processor.combineImages(files, config, [])
      
      // 生成分数汇总
      const scoreSummary = processor.generateScoreSummary(files)
      
      // 更新状态
      setProcessedImages(processedImages)
      setScoreSummary(scoreSummary)
      setCurrentStep('export')
      
      // 直接跳转到结果导出页面
      navigate('/export')
      
    } catch (error) {
      console.error('图片拼接失败:', error)
      setErrors(['图片拼接失败，请重试'])
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto space-y-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-center text-2xl font-bold">
            图片拼接工具
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 文件上传按钮 */}
          <div className="text-center">
            <Button 
              variant="outline" 
              size="lg" 
              className="w-full h-16 text-lg"
              disabled={isUploading}
              onClick={triggerFileSelect}
            >
              <Upload className="w-6 h-6 mr-2" />
              {isUploading ? '处理中...' : '选择图片文件'}
            </Button>
            <input
              id="file-input"
              type="file"
              multiple
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={handleFileSelect}
              className="hidden"
              disabled={isUploading}
            />
            <p className="text-sm text-gray-500 mt-2">
              支持 JPG、PNG、WebP 格式，可批量选择
            </p>
          </div>

          {/* 基础计分选择 */}
          <div className="space-y-2">
            <Label htmlFor="baseScore" className="text-base font-medium">
              基础计分
            </Label>
            <Input
              id="baseScore"
              type="number"
              min="0"
              max="100"
              value={baseScore}
              onChange={(e) => setBaseScore(Number(e.target.value) || 1)}
              className="text-center text-lg"
              placeholder="1"
            />
            <p className="text-sm text-gray-500">
              每张图片的基础分数，拼接图分数 = 基础分数 × 图片数量
            </p>
            
            {/* 快速设置分数按钮 */}
            <div className="flex gap-2 mt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBaseScore(1)}
                className={`flex-1 ${baseScore === 1 ? 'bg-blue-50 border-blue-300' : ''}`}
              >
                1 分
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBaseScore(3)}
                className={`flex-1 ${baseScore === 3 ? 'bg-blue-50 border-blue-300' : ''}`}
              >
                3 分
              </Button>
            </div>
          </div>

          {/* 已选择文件数量显示 */}
          {files.length > 0 && (
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <p className="text-lg font-medium text-blue-900">
                已选择 {files.length} 张图片
              </p>
              <p className="text-sm text-blue-700">
                {files.length <= 9 
                  ? `将生成 1 个拼接图，分数：${baseScore * files.length}`
                  : `将生成 ${Math.ceil(files.length / 9)} 个拼接图，总分：${baseScore * files.length}`
                }
              </p>
            </div>
          )}

          {/* 开始拼接按钮 */}
          <Button 
            onClick={handleStartStitching}
            size="lg" 
            className="w-full h-16 text-lg font-bold"
            disabled={files.length === 0 || isUploading}
          >
            <Play className="w-6 h-6 mr-2" />
            开始拼接
          </Button>
        </CardContent>
      </Card>

      {/* 错误信息 */}
      {errors.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-1">
              {errors.map((error, index) => (
                <div key={index}>{error}</div>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}

export default UploadPage