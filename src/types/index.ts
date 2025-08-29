// 图片数据接口
export interface ImageData {
  id: string
  file: File
  preview: string
  fileName: string
  width: number
  height: number
  size: number
  score: number // 图片分数
  index: number // 图片序号
  position?: { x: number; y: number }
  annotated?: boolean
  uploadTime: Date
}

// 文件验证结果接口
export interface ValidationResult {
  isValid: boolean
  errors: string[]
  warnings: string[]
}

// 拼接配置接口
export interface CombineConfig {
  mode: 'auto' | 'custom' | 'manual'
  gridSize: number // 每行图片数量（自动计算最佳布局）
  spacing: number // 图片间距
  backgroundColor: string // 背景色
  maxWidth: number // 最大宽度
  showImageNumbers: boolean // 是否显示图片序号
  showScoreSummary: boolean // 是否显示分数汇总
  scoreSummaryPosition: 'bottom' | 'right' | 'top' | 'left' // 分数汇总位置
  autoScoreConfig: AutoScoreConfig
}

// 自动化分数设置接口
export interface AutoScoreConfig {
  mode: 'uniform' | 'increment' | 'decrement' | 'random'
  baseScore: number
  increment: number
}

// 分数规则接口
export interface ScoreRule {
  condition: string
  score: number
  description: string
}

// 文本标注接口
export interface TextAnnotation {
  id: string
  text: string
  x: number
  y: number
  fontSize: number
  color: string
  fontFamily: string
  fontWeight: string
  backgroundColor?: string
  rotation?: number
}

// 分数汇总接口
export interface ScoreSummary {
  totalImages: number // 图片总数
  totalScore: number // 总分
  averageScore: number // 平均分
  imageScores: Array<{
    imageId: string
    index: number
    fileName: string
    score: number
    position: number
    annotated: boolean
  }>
}

// 应用状态接口
export interface AppState {
  // 文件状态
  files: ImageData[]
  currentGroup: number
  uploadProgress: number
  
  // 处理配置
  combineConfig: CombineConfig
  annotations: TextAnnotation[]
  
  // 分数相关
  scoreSummary: ScoreSummary
  showScoreSummary: boolean
  
  // UI状态
  currentStep: 'upload' | 'preview' | 'process' | 'export'
  isProcessing: boolean
  annotationMode: boolean
  autoScoreEnabled: boolean
  
  // 结果
  processedImages: Blob[]
  
  // Actions
  setFiles: (files: ImageData[]) => void
  addFiles: (files: ImageData[]) => void
  removeFile: (id: string) => void
  updateFile: (id: string, updates: Partial<ImageData>) => void
  setCurrentStep: (step: AppState['currentStep']) => void
  setCombineConfig: (config: Partial<CombineConfig>) => void
  addAnnotation: (annotation: TextAnnotation) => void
  updateAnnotation: (id: string, updates: Partial<TextAnnotation>) => void
  removeAnnotation: (id: string) => void
  setScoreSummary: (summary: ScoreSummary) => void
  setProcessedImages: (images: Blob[]) => void
  setUploadProgress: (progress: number) => void
  setIsProcessing: (processing: boolean) => void
  setAnnotationMode: (mode: boolean) => void
  setAutoScoreEnabled: (enabled: boolean) => void
  updateScoreSummary: () => void
  reset: () => void
}

// 图片处理器接口
export interface ImageProcessor {
  // 图片拼接
  combineImages(images: File[], config: CombineConfig): Promise<Blob>
  // 添加文本标注
  addTextAnnotation(canvas: HTMLCanvasElement, annotations: TextAnnotation[]): void
  // 质量优化
  optimizeQuality(canvas: HTMLCanvasElement, quality: number): Blob
}

// 文件管理器接口
export interface FileManager {
  // 文件验证
  validateFiles(files: FileList): ValidationResult
  // 批量读取
  readFiles(files: File[]): Promise<ImageData[]>
  // 智能分组处理
  groupImages(images: ImageData[]): ImageData[][]
  // 生成分数汇总
  generateScoreSummary(images: ImageData[]): ScoreSummary
}

// 处理进度接口
export interface ProcessProgress {
  current: number
  total: number
  percentage: number
  stage: 'uploading' | 'processing' | 'combining' | 'annotating' | 'exporting'
  message: string
}

// 导出选项接口
export interface ExportOptions {
  format: 'png' | 'jpeg' | 'webp'
  quality: number
  includeMetadata: boolean
  includeScoreReport: boolean
  fileName: string
}