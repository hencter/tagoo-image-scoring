import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Switch } from '../components/ui/switch'
import { Separator } from '../components/ui/separator'
import { 
  Eye, 
  Settings, 
  Grid3X3, 
  Palette,
  ArrowRight,
  Info
} from 'lucide-react'
import { cn } from '../lib/utils'

const PreviewPage = () => {
  const navigate = useNavigate()
  const { 
    files, 
    combineConfig, 
    setCombineConfig, 
    setCurrentStep 
  } = useAppStore()

  // 如果没有图片，重定向到上传页面
  if (files.length === 0) {
    navigate('/upload')
    return null
  }

  // 计算拼接配置
  const totalImages = files.length
  const suggestedGridSize = Math.ceil(Math.sqrt(totalImages))
  const rows = Math.ceil(totalImages / combineConfig.gridSize)
  const cols = Math.min(totalImages, combineConfig.gridSize)

  // 继续到处理页面
  const handleContinue = () => {
    setCurrentStep('process')
    navigate('/process')
  }

  // 格式化文件大小
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center space-x-2">
        <Eye className="w-6 h-6 text-blue-600" />
        <h2 className="text-2xl font-bold text-gray-900">图片预览与参数设置</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 图片预览区域 */}
        <div className="lg:col-span-2 space-y-6">
          {/* 图片统计 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>图片概览</span>
                <Badge variant="secondary">{totalImages} 张图片</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-blue-600">{totalImages}</div>
                  <div className="text-sm text-gray-500">总图片数</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {formatFileSize(files.reduce((sum, file) => sum + file.size, 0))}
                  </div>
                  <div className="text-sm text-gray-500">总大小</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600">{rows} × {cols}</div>
                  <div className="text-sm text-gray-500">拼接布局</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-orange-600">
                    {files.reduce((sum, file) => sum + file.score, 0)}
                  </div>
                  <div className="text-sm text-gray-500">总分数</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 图片网格预览 */}
          <Card>
            <CardHeader>
              <CardTitle>图片预览</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {files.map((imageData, index) => (
                  <div key={imageData.id} className="relative group">
                    <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 border-2 border-transparent hover:border-blue-300 transition-colors">
                      <img
                        src={imageData.preview}
                        alt={imageData.file.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    
                    {/* 图片信息覆盖层 */}
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 rounded-lg flex items-center justify-center">
                      <div className="text-white text-xs text-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="font-medium">#{index + 1}</div>
                        <div>{imageData.width}×{imageData.height}</div>
                        <div>分数: {imageData.score}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 参数设置区域 */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Settings className="w-5 h-5" />
                <span>拼接参数</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 拼接模式 */}
              <div className="space-y-2">
                <Label>拼接模式</Label>
                <Select 
                  value={combineConfig.mode} 
                  onValueChange={(value: 'auto' | 'manual') => 
                    setCombineConfig({ mode: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">自动布局</SelectItem>
                    <SelectItem value="manual">手动设置</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* 网格大小 */}
              <div className="space-y-2">
                <Label>每行图片数量</Label>
                <div className="flex items-center space-x-2">
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={combineConfig.gridSize}
                    onChange={(e) => setCombineConfig({ gridSize: parseInt(e.target.value) || 3 })}
                    className="flex-1"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCombineConfig({ gridSize: suggestedGridSize })}
                  >
                    建议: {suggestedGridSize}
                  </Button>
                </div>
                <p className="text-xs text-gray-500">
                  当前布局: {rows} 行 × {cols} 列
                </p>
              </div>

              <Separator />

              {/* 样式设置 */}
              <div className="space-y-4">
                <Label className="flex items-center space-x-2">
                  <Palette className="w-4 h-4" />
                  <span>样式设置</span>
                </Label>
                
                {/* 图片间距 */}
                <div className="space-y-2">
                  <Label className="text-sm">图片间距 (px)</Label>
                  <Input
                    type="number"
                    min="0"
                    max="50"
                    value={combineConfig.spacing}
                    onChange={(e) => setCombineConfig({ spacing: parseInt(e.target.value) || 0 })}
                  />
                </div>

                {/* 背景颜色 */}
                <div className="space-y-2">
                  <Label className="text-sm">背景颜色</Label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={combineConfig.backgroundColor}
                      onChange={(e) => setCombineConfig({ backgroundColor: e.target.value })}
                      className="w-10 h-10 rounded border border-gray-300"
                    />
                    <Input
                      value={combineConfig.backgroundColor}
                      onChange={(e) => setCombineConfig({ backgroundColor: e.target.value })}
                      placeholder="#ffffff"
                      className="flex-1"
                    />
                  </div>
                </div>

                {/* 最大宽度 */}
                <div className="space-y-2">
                  <Label className="text-sm">最大宽度 (px)</Label>
                  <Input
                    type="number"
                    min="800"
                    max="4000"
                    value={combineConfig.maxWidth}
                    onChange={(e) => setCombineConfig({ maxWidth: parseInt(e.target.value) || 1920 })}
                  />
                </div>
              </div>

              <Separator />

              {/* 分数汇总设置 */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>显示分数汇总</Label>
                  <Switch
                    checked={combineConfig.showScoreSummary}
                    onCheckedChange={(checked) => setCombineConfig({ showScoreSummary: checked })}
                  />
                </div>
                
                {combineConfig.showScoreSummary && (
                  <div className="space-y-2">
                    <Label className="text-sm">汇总位置</Label>
                    <Select 
                      value={combineConfig.scoreSummaryPosition} 
                      onValueChange={(value: 'top' | 'bottom' | 'left' | 'right') => 
                        setCombineConfig({ scoreSummaryPosition: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="top">顶部</SelectItem>
                        <SelectItem value="bottom">底部</SelectItem>
                        <SelectItem value="left">左侧</SelectItem>
                        <SelectItem value="right">右侧</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 预览信息 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Info className="w-5 h-5" />
                <span>预览信息</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">拼接布局:</span>
                <span className="font-medium">{rows} × {cols}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">预计尺寸:</span>
                <span className="font-medium">约 {combineConfig.maxWidth}px 宽</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">图片间距:</span>
                <span className="font-medium">{combineConfig.spacing}px</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">分数汇总:</span>
                <span className="font-medium">
                  {combineConfig.showScoreSummary ? '显示' : '隐藏'}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* 继续按钮 */}
          <Button onClick={handleContinue} size="lg" className="w-full">
            <ArrowRight className="w-4 h-4 mr-2" />
            开始拼接处理
          </Button>
        </div>
      </div>
    </div>
  )
}

export default PreviewPage