import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Switch } from '../components/ui/switch'
import { Badge } from '../components/ui/badge'
import { Alert, AlertDescription } from '../components/ui/alert'
import { 
  Download, 
  FileImage, 
  FileText,
  Settings,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Share2
} from 'lucide-react'
import { cn } from '../lib/utils'
import type { ExportOptions } from '../types'

const ExportPage = () => {
  const navigate = useNavigate()
  const downloadLinkRef = useRef<HTMLAnchorElement>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [exportComplete, setExportComplete] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  
  const { 
    files, 
    combineConfig, 
    annotations,
    scoreSummary,
    processedImages,
    setCurrentStep,
    reset
  } = useAppStore()

  // 如果没有处理结果，重定向到处理页面
  if (processedImages.length === 0) {
    navigate('/process')
    return null
  }

  // 导出选项
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'png',
    quality: 0.9,
    includeMetadata: true,
    includeScoreReport: true,
    fileName: `image-scoring-result-${new Date().toISOString().split('T')[0]}`
  })

  // 生成分数报告
  const generateScoreReport = () => {
    const report = {
      exportTime: new Date().toISOString(),
      totalImages: scoreSummary.totalImages,
      totalScore: scoreSummary.totalScore,
      averageScore: scoreSummary.averageScore,
      combineConfig: {
        gridSize: combineConfig.gridSize,
        spacing: combineConfig.spacing,
        backgroundColor: combineConfig.backgroundColor,
        maxWidth: combineConfig.maxWidth
      },
      imageScores: scoreSummary.imageScores,
      annotations: annotations.map(ann => ({
        text: ann.text,
        position: { x: ann.x, y: ann.y },
        style: {
          fontSize: ann.fontSize,
          color: ann.color,
          fontFamily: ann.fontFamily,
          fontWeight: ann.fontWeight
        }
      }))
    }
    
    return JSON.stringify(report, null, 2)
  }

  // 导出图片
  const exportImage = async () => {
    setIsExporting(true)
    setExportError(null)
    
    try {
      // 导出所有拼接图
      for (let i = 0; i < processedImages.length; i++) {
        const processedImage = processedImages[i]
        
        // 创建下载链接
        const url = URL.createObjectURL(processedImage)
        const link = downloadLinkRef.current
        
        if (link) {
          const fileName = processedImages.length > 1 
            ? `${exportOptions.fileName}-${i + 1}.${exportOptions.format}`
            : `${exportOptions.fileName}.${exportOptions.format}`
          
          link.href = url
          link.download = fileName
          link.click()
          
          // 等待一小段时间，避免浏览器阻止多个下载
          await new Promise(resolve => setTimeout(resolve, 500))
        }
        
        URL.revokeObjectURL(url)
      }
      
      // 如果需要导出分数报告
      if (exportOptions.includeScoreReport) {
        const reportContent = generateScoreReport()
        const reportBlob = new Blob([reportContent], { type: 'application/json' })
        const reportUrl = URL.createObjectURL(reportBlob)
        
        // 创建临时链接下载报告
        const reportLink = document.createElement('a')
        reportLink.href = reportUrl
        reportLink.download = `${exportOptions.fileName}-report.json`
        reportLink.click()
        
        URL.revokeObjectURL(reportUrl)
      }
      
      setExportComplete(true)
      
    } catch (error) {
      console.error('导出失败:', error)
      setExportError('导出失败，请重试')
    } finally {
      setIsExporting(false)
    }
  }

  // 重新开始
  const handleRestart = () => {
    reset()
    setCurrentStep('upload')
    navigate('/upload')
  }

  // 返回处理页面
  const handleBackToProcess = () => {
    setCurrentStep('process')
    navigate('/process')
  }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Download className="w-6 h-6 text-green-600" />
          <h2 className="text-2xl font-bold text-gray-900">结果导出</h2>
        </div>
        
        <div className="flex items-center space-x-3">
          <Button variant="outline" onClick={handleBackToProcess}>
            <Settings className="w-4 h-4 mr-2" />
            返回处理
          </Button>
          <Button variant="outline" onClick={handleRestart}>
            <RotateCcw className="w-4 h-4 mr-2" />
            重新开始
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 导出设置 */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Settings className="w-5 h-5" />
                <span>导出设置</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>文件名</Label>
                <Input
                  value={exportOptions.fileName}
                  onChange={(e) => setExportOptions(prev => ({ 
                    ...prev, 
                    fileName: e.target.value 
                  }))}
                  placeholder="输入文件名"
                />
              </div>
              
              <div className="space-y-2">
                <Label>导出格式</Label>
                <Select 
                  value={exportOptions.format} 
                  onValueChange={(value: 'png' | 'jpeg' | 'webp') => 
                    setExportOptions(prev => ({ ...prev, format: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="png">PNG (推荐)</SelectItem>
                    <SelectItem value="jpeg">JPEG</SelectItem>
                    <SelectItem value="webp">WebP</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {exportOptions.format === 'jpeg' && (
                <div className="space-y-2">
                  <Label>图片质量 ({Math.round(exportOptions.quality * 100)}%)</Label>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.1"
                    value={exportOptions.quality}
                    onChange={(e) => setExportOptions(prev => ({ 
                      ...prev, 
                      quality: parseFloat(e.target.value) 
                    }))}
                    className="w-full"
                  />
                </div>
              )}
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">包含元数据</Label>
                  <Switch
                    checked={exportOptions.includeMetadata}
                    onCheckedChange={(checked) => setExportOptions(prev => ({ 
                      ...prev, 
                      includeMetadata: checked 
                    }))}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label className="text-sm">导出分数报告</Label>
                  <Switch
                    checked={exportOptions.includeScoreReport}
                    onCheckedChange={(checked) => setExportOptions(prev => ({ 
                      ...prev, 
                      includeScoreReport: checked 
                    }))}
                  />
                </div>
              </div>
              
              <Button 
                onClick={exportImage} 
                disabled={isExporting}
                className="w-full"
                size="lg"
              >
                {isExporting ? (
                  <>
                    <Download className="w-4 h-4 mr-2 animate-spin" />
                    导出中...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    开始导出
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* 导出状态 */}
          {exportComplete && (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>
                导出成功！文件已保存到下载文件夹。
                {exportOptions.includeScoreReport && (
                  <span className="block mt-1 text-sm">
                    分数报告也已一同导出。
                  </span>
                )}
              </AlertDescription>
            </Alert>
          )}
          
          {exportError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {exportError}
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* 预览和统计 */}
        <div className="lg:col-span-2 space-y-6">
          {/* 处理结果预览 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileImage className="w-5 h-5" />
                <span>处理结果预览</span>
                {processedImages.length > 1 && (
                  <Badge variant="secondary">
                    {processedImages.length} 个拼接图
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {processedImages.map((image, index) => (
                  <div key={index} className="border rounded-lg overflow-auto max-h-[300px] bg-gray-50">
                    <div className="p-2 bg-gray-100 text-sm font-medium">
                      拼接图 {index + 1}
                    </div>
                    <img
                      src={URL.createObjectURL(image)}
                      alt={`处理结果 ${index + 1}`}
                      className="max-w-full h-auto"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 统计信息 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="w-5 h-5" />
                <span>统计信息</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {scoreSummary.totalImages}
                  </div>
                  <div className="text-sm text-gray-600">总图片数</div>
                </div>
                
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {scoreSummary.totalScore}
                  </div>
                  <div className="text-sm text-gray-600">总分数</div>
                </div>
                
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {scoreSummary.averageScore.toFixed(1)}
                  </div>
                  <div className="text-sm text-gray-600">平均分数</div>
                </div>
                
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600">
                    {annotations.length}
                  </div>
                  <div className="text-sm text-gray-600">标注数量</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 详细分数列表 */}
          <Card>
            <CardHeader>
              <CardTitle>详细分数列表</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-64 overflow-y-auto">
                <div className="space-y-2">
                  {scoreSummary.imageScores.map((score, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                      <div className="flex items-center space-x-3">
                        <Badge variant="outline">{score.index}</Badge>
                        <span className="font-medium">{score.fileName}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-lg font-bold text-blue-600">
                          {score.score}
                        </span>
                        <span className="text-sm text-gray-500">分</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 隐藏的下载链接 */}
      <a ref={downloadLinkRef} style={{ display: 'none' }} />
    </div>
  )
}

export default ExportPage