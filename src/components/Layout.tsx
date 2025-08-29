import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { Button } from './ui/button'
import { Progress } from './ui/progress'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { 
  Upload, 
  Eye, 
  Settings, 
  Download,
  ArrowLeft,
  ArrowRight
} from 'lucide-react'
import { cn } from '../lib/utils'

const Layout = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { currentStep, files, isProcessing } = useAppStore()

  const steps = [
    { key: 'upload', label: '文件上传', icon: Upload, path: '/upload' },
    { key: 'export', label: '结果导出', icon: Download, path: '/export' }
  ]

  const currentStepIndex = steps.findIndex(step => location.pathname === step.path)
  const progress = ((currentStepIndex + 1) / steps.length) * 100

  const canGoNext = () => {
    switch (currentStep) {
      case 'upload':
        return files.length >= 9
      case 'preview':
        return files.length >= 9
      case 'process':
        return !isProcessing
      default:
        return true
    }
  }

  const canGoPrev = () => {
    return currentStepIndex > 0 && !isProcessing
  }

  const handleNext = () => {
    if (currentStepIndex < steps.length - 1 && canGoNext()) {
      navigate(steps[currentStepIndex + 1].path)
    }
  }

  const handlePrev = () => {
    if (currentStepIndex > 0 && canGoPrev()) {
      navigate(steps[currentStepIndex - 1].path)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-center h-auto sm:h-16 py-4 sm:py-0">
            <div className="flex flex-col sm:flex-row items-center space-y-2 sm:space-y-0 sm:space-x-4 mb-2 sm:mb-0">
              <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 text-center sm:text-left">
                图片批量处理与计分标注系统
              </h1>
              <Badge variant="secondary" className="text-xs">
                v1.0.0
              </Badge>
            </div>
            
            {files.length > 0 && (
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <span>已上传:</span>
                <Badge variant="outline">{files.length} 张图片</Badge>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Progress Steps */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-center sm:justify-between mb-4">
            {steps.map((step, index) => {
              const Icon = step.icon
              const isActive = location.pathname === step.path
              const isCompleted = currentStepIndex > index
              
              return (
                <div key={step.key} className="flex items-center">
                  <div className={cn(
                    "flex items-center justify-center w-12 h-12 sm:w-10 sm:h-10 rounded-full border-2 transition-colors",
                    isActive 
                      ? "bg-blue-600 border-blue-600 text-white" 
                      : isCompleted 
                        ? "bg-green-600 border-green-600 text-white"
                        : "bg-gray-100 border-gray-300 text-gray-400"
                  )}>
                    <Icon className="w-6 h-6 sm:w-5 sm:h-5" />
                  </div>
                  <span className={cn(
                    "ml-2 text-base sm:text-sm font-medium",
                    isActive ? "text-blue-600" : isCompleted ? "text-green-600" : "text-gray-400"
                  )}>
                    {step.label}
                  </span>
                  {index < steps.length - 1 && (
                    <div className={cn(
                      "w-16 sm:w-24 lg:w-32 h-0.5 mx-4 sm:mx-6",
                      isCompleted ? "bg-green-600" : "bg-gray-300"
                    )} />
                  )}
                </div>
              )
            })}
          </div>
          
          <Progress value={progress} className="h-2" />
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <Outlet />
      </main>

      {/* Navigation Footer */}
      <footer className="bg-white border-t mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className={cn(
            "flex flex-col sm:flex-row items-center space-y-3 sm:space-y-0",
            currentStepIndex > 0 ? "justify-between" : "justify-center sm:justify-end"
          )}>
            {currentStepIndex > 0 && (
              <Button
                variant="outline"
                onClick={handlePrev}
                disabled={!canGoPrev()}
                className="flex items-center space-x-2 w-full sm:w-auto h-12 sm:h-10 text-base sm:text-sm"
              >
                <ArrowLeft className="w-5 h-5 sm:w-4 sm:h-4" />
                <span>上一步</span>
              </Button>
            )}
            
            <div className="text-sm text-gray-500 order-first sm:order-none">
              第 {currentStepIndex + 1} 步，共 {steps.length} 步
            </div>
            
            {currentStepIndex < steps.length - 1 && (
              <Button
                onClick={handleNext}
                disabled={!canGoNext()}
                className="flex items-center space-x-2 w-full sm:w-auto h-12 sm:h-10 text-base sm:text-sm"
              >
                <span>下一步</span>
                <ArrowRight className="w-5 h-5 sm:w-4 sm:h-4" />
              </Button>
            )}
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Layout