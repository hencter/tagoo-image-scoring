import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Switch } from '../components/ui/switch'
import { Badge } from '../components/ui/badge'
import { Progress } from '../components/ui/progress'
import { Separator } from '../components/ui/separator'
import { Alert, AlertDescription } from '../components/ui/alert'
import { 
  Settings, 
  Wand2, 
  Type, 
  Palette,
  Download,
  RotateCcw,
  Play,
  Pause,
  CheckCircle2,
  AlertCircle,
  Plus,
  X
} from 'lucide-react'
import { cn } from '../lib/utils'
import { ImageProcessor } from '../utils/ImageProcessor'
import type { TextAnnotation, AutoScoreConfig } from '../types'

const ProcessPage = () => {
  const navigate = useNavigate()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [processProgress, setProcessProgress] = useState(0)
  const [previewReady, setPreviewReady] = useState(false)
  const [selectedAnnotation, setSelectedAnnotation] = useState<string | null>(null)
  const [newAnnotation, setNewAnnotation] = useState<Partial<TextAnnotation>>({
    text: '',
    x: 50,
    y: 50,
    fontSize: 16,
    color: '#000000',
    fontFamily: 'Arial',
    fontWeight: 'normal'
  })
  
  const {
    files,
    combineConfig, 
    annotations,
    scoreSummary,
    isProcessing,
    setCurrentStep,
    setIsProcessing,
    addAnnotation,
    updateAnnotation,
    removeAnnotation,
    updateFile,
    setProcessedImages
  } = useAppStore()

  // 如果没有图片，重定向到上传页面
  if (files.length === 0) {
    navigate('/upload')
    return null
  }

  // 自动分数配置
  const [autoScoreConfig, setAutoScoreConfig] = useState<AutoScoreConfig>({
    mode: 'uniform',
    baseScore: 100,
    increment: 0
  })

  // 应用自动分数
  const applyAutoScore = () => {
    files.forEach((file, index) => {
      let newScore = autoScoreConfig.baseScore
      
      switch (autoScoreConfig.mode) {
        case 'increment':
          newScore = autoScoreConfig.baseScore + (index * autoScoreConfig.increment)
          break
        case 'decrement':
          newScore = autoScoreConfig.baseScore - (index * autoScoreConfig.increment)
          break
        case 'random':
          newScore = Math.floor(Math.random() * (autoScoreConfig.baseScore - 50 + 1)) + 50
          break
        default: // uniform
          newScore = autoScoreConfig.baseScore
      }
      
      updateFile(file.id, { score: Math.max(0, newScore) })
    })
  }

  // 添加标注
  const handleAddAnnotation = () => {
    if (!newAnnotation.text?.trim()) return
    
    const annotation: TextAnnotation = {
      id: `annotation_${Date.now()}`,
      text: newAnnotation.text,
      x: newAnnotation.x || 50,
      y: newAnnotation.y || 50,
      fontSize: newAnnotation.fontSize || 16,
      color: newAnnotation.color || '#000000',
      fontFamily: newAnnotation.fontFamily || 'Arial',
      fontWeight: newAnnotation.fontWeight || 'normal',
      backgroundColor: newAnnotation.backgroundColor,
      rotation: newAnnotation.rotation || 0
    }
    
    addAnnotation(annotation)
    setNewAnnotation({
      text: '',
      x: 50,
      y: 50,
      fontSize: 16,
      color: '#000000',
      fontFamily: 'Arial',
      fontWeight: 'normal'
    })
  }

  // 开始处理图片
  const startProcessing = async () => {
    setIsProcessing(true)
    setProcessProgress(0)
    
    try {
      // 模拟处理过程
      for (let i = 0; i <= 100; i += 10) {
        setProcessProgress(i)
        await new Promise(resolve => setTimeout(resolve, 200))
      }
      
      // 生成预览
      await generatePreview()
      setPreviewReady(true)
      
    } catch (error) {
      console.error('处理失败:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  // 生成预览
  const generatePreview = async () => {
    try {
      // 使用ImageProcessor生成多个3x3拼接图
      const processor = new ImageProcessor(undefined, autoScoreConfig.baseScore)
      const blobs = await processor.combineImages(
        files,
        combineConfig,
        annotations
      )
      
      // 保存生成的拼接图
      setProcessedImages(blobs)
      
      // 在画布上显示第一个拼接图作为预览
      if (blobs.length > 0 && canvasRef.current) {
        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        if (ctx) {
          const img = new Image()
          img.onload = () => {
            canvas.width = img.width
            canvas.height = img.height
            ctx.drawImage(img, 0, 0)
          }
          img.src = URL.createObjectURL(blobs[0])
        }
      }
    } catch (error) {
      console.error('生成预览失败:', error)
    }
  }

  // 继续到导出页面
  const handleContinue = () => {
    if (!previewReady) return
    
    setCurrentStep('export')
    navigate('/export')
  }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Settings className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-900">拼接处理与标注</h2>
        </div>
        
        {previewReady && (
          <Button onClick={handleContinue} size="lg">
            <Download className="w-4 h-4 mr-2" />
            继续导出
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* 工具面板 */}
        <div className="lg:col-span-1 space-y-6">
          {/* 自动分数设置 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Wand2 className="w-5 h-5" />
                <span>自动分数</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>分数模式</Label>
                <Select 
                  value={autoScoreConfig.mode} 
                  onValueChange={(value: AutoScoreConfig['mode']) => 
                    setAutoScoreConfig(prev => ({ ...prev, mode: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="uniform">统一分数</SelectItem>
                    <SelectItem value="increment">递增分数</SelectItem>
                    <SelectItem value="decrement">递减分数</SelectItem>
                    <SelectItem value="random">随机分数</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label>基础分数</Label>
                <Input
                  type="number"
                  min="0"
                  max="1000"
                  value={autoScoreConfig.baseScore}
                  onChange={(e) => setAutoScoreConfig(prev => ({ 
                    ...prev, 
                    baseScore: parseInt(e.target.value) || 0 
                  }))}
                />
              </div>
              
              {(autoScoreConfig.mode === 'increment' || autoScoreConfig.mode === 'decrement') && (
                <div className="space-y-2">
                  <Label>步长</Label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={autoScoreConfig.increment}
                    onChange={(e) => setAutoScoreConfig(prev => ({ 
                      ...prev, 
                      increment: parseInt(e.target.value) || 0 
                    }))}
                  />
                </div>
              )}
              
              <Button onClick={applyAutoScore} className="w-full">
                应用自动分数
              </Button>
            </CardContent>
          </Card>

          {/* 文本标注 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Type className="w-5 h-5" />
                <span>文本标注</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>标注文本</Label>
                <Input
                  value={newAnnotation.text}
                  onChange={(e) => setNewAnnotation(prev => ({ ...prev, text: e.target.value }))}
                  placeholder="输入标注文本"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">X 位置</Label>
                  <Input
                    type="number"
                    min="0"
                    value={newAnnotation.x}
                    onChange={(e) => setNewAnnotation(prev => ({ 
                      ...prev, 
                      x: parseInt(e.target.value) || 0 
                    }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Y 位置</Label>
                  <Input
                    type="number"
                    min="0"
                    value={newAnnotation.y}
                    onChange={(e) => setNewAnnotation(prev => ({ 
                      ...prev, 
                      y: parseInt(e.target.value) || 0 
                    }))}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>字体大小</Label>
                <Input
                  type="number"
                  min="8"
                  max="72"
                  value={newAnnotation.fontSize}
                  onChange={(e) => setNewAnnotation(prev => ({ 
                    ...prev, 
                    fontSize: parseInt(e.target.value) || 16 
                  }))}
                />
              </div>
              
              <div className="space-y-2">
                <Label>文字颜色</Label>
                <div className="flex items-center space-x-2">
                  <input
                    type="color"
                    value={newAnnotation.color}
                    onChange={(e) => setNewAnnotation(prev => ({ ...prev, color: e.target.value }))}
                    className="w-10 h-10 rounded border border-gray-300"
                  />
                  <Input
                    value={newAnnotation.color}
                    onChange={(e) => setNewAnnotation(prev => ({ ...prev, color: e.target.value }))}
                    placeholder="#000000"
                    className="flex-1"
                  />
                </div>
              </div>
              
              <Button onClick={handleAddAnnotation} className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                添加标注
              </Button>
            </CardContent>
          </Card>

          {/* 已添加的标注列表 */}
          {annotations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>标注列表</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {annotations.map((annotation) => (
                    <div key={annotation.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{annotation.text}</p>
                        <p className="text-xs text-gray-500">
                          位置: ({annotation.x}, {annotation.y})
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeAnnotation(annotation.id)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* 预览区域 */}
        <div className="lg:col-span-3 space-y-6">
          {/* 处理控制 */}
          <Card>
            <CardHeader>
              <CardTitle>处理控制</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <Button
                    onClick={startProcessing}
                    disabled={isProcessing}
                    size="lg"
                  >
                    {isProcessing ? (
                      <>
                        <Pause className="w-4 h-4 mr-2" />
                        处理中...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 mr-2" />
                        开始处理
                      </>
                    )}
                  </Button>
                  
                  {previewReady && (
                    <Badge variant="secondary" className="flex items-center space-x-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>处理完成</span>
                    </Badge>
                  )}
                </div>
                
                <div className="text-sm text-gray-600">
                  {files.length} 张图片 • 将生成 {Math.ceil(files.length / 9)} 个3x3拼接图
                </div>
              </div>
              
              {isProcessing && (
                <div className="mt-4">
                  <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                    <span>处理进度</span>
                    <span>{processProgress}%</span>
                  </div>
                  <Progress value={processProgress} className="h-2" />
                </div>
              )}
            </CardContent>
          </Card>

          {/* 预览画布 */}
          <Card>
            <CardHeader>
              <CardTitle>拼接预览</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg overflow-auto max-h-[600px] bg-gray-50">
                <canvas
                  ref={canvasRef}
                  className="max-w-full h-auto"
                  style={{ display: previewReady ? 'block' : 'none' }}
                />
                
                {!previewReady && (
                  <div className="flex items-center justify-center h-64 text-gray-500">
                    <div className="text-center">
                      <Settings className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                      <p>点击"开始处理"生成拼接预览</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default ProcessPage