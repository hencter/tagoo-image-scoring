import type { ImageData, CombineConfig, TextAnnotation, ScoreSummary, ProcessProgress } from '../types'

export class ImageProcessor {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private progressCallback?: (progress: ProcessProgress) => void
  private baseScore: number = 1 // 基础分数，默认1分

  constructor(canvas?: HTMLCanvasElement, baseScore: number = 1) {
    this.canvas = canvas || document.createElement('canvas')
    const ctx = this.canvas.getContext('2d')
    if (!ctx) {
      throw new Error('无法获取Canvas 2D上下文')
    }
    this.ctx = ctx
    this.baseScore = baseScore
  }

  /**
   * 设置进度回调
   */
  setProgressCallback(callback: (progress: ProcessProgress) => void): void {
    this.progressCallback = callback
  }

  /**
   * 设置基础分数
   */
  setBaseScore(score: number): void {
    this.baseScore = score
  }

  /**
   * 获取基础分数
   */
  getBaseScore(): number {
    return this.baseScore
  }

  /**
   * 计算拼接图分数：基础分数 × 图片数量
   */
  calculateGridScore(imageCount: number): number {
    return this.baseScore * imageCount
  }

  /**
   * 计算总分数：基础分数 × 总图片数量
   */
  calculateTotalScore(totalImageCount: number): number {
    return this.baseScore * totalImageCount
  }

  /**
   * 报告进度
   */
  private reportProgress(current: number, total: number, message: string): void {
    if (this.progressCallback) {
      this.progressCallback({
        current,
        total,
        percentage: Math.round((current / total) * 100),
        stage: 'processing',
        message
      })
    }
  }

  /**
   * 计算智能布局
   */
  static calculateLayout(imageCount: number, maxColumns: number = 9): { rows: number; cols: number; totalSlots: number; grids: Array<{imageCount: number; startIndex: number}> } {
    if (imageCount <= 0) return { rows: 0, cols: 0, totalSlots: 0, grids: [] }
    
    const grids: Array<{imageCount: number; startIndex: number}> = []
    
    if (imageCount <= 9) {
      // 不足或等于9张图片，按实际数量智能布局
      let cols, rows
      if (imageCount <= 3) {
        cols = imageCount
        rows = 1
      } else if (imageCount <= 6) {
        cols = 3
        rows = 2
      } else {
        cols = 3
        rows = 3
      }
      
      grids.push({ imageCount, startIndex: 0 })
      return { rows, cols, totalSlots: imageCount, grids }
    } else {
      // 超过9张图片，按9张一组进行分组
      const fullGrids = Math.floor(imageCount / 9)
      const remainingImages = imageCount % 9
      
      // 添加完整的3x3网格
      for (let i = 0; i < fullGrids; i++) {
        grids.push({ imageCount: 9, startIndex: i * 9 })
      }
      
      // 添加剩余图片的网格（如果有）
      if (remainingImages > 0) {
        grids.push({ imageCount: remainingImages, startIndex: fullGrids * 9 })
      }
      
      // 计算总体布局：每个网格按行排列
      const totalGrids = grids.length
      const gridsPerRow = Math.ceil(Math.sqrt(totalGrids))
      const gridRows = Math.ceil(totalGrids / gridsPerRow)
      
      return { 
        rows: gridRows * 3, 
        cols: gridsPerRow * 3, 
        totalSlots: imageCount,
        grids
      }
    }
  }

  /**
   * 计算画布尺寸
   */
  static calculateCanvasSize(
    imageCount: number,
    config: CombineConfig,
    images?: ImageData[]
  ): { width: number; height: number; layout: { rows: number; cols: number; totalSlots: number; grids: Array<{imageCount: number; startIndex: number}> } } {
    const layout = this.calculateLayout(imageCount, config.gridSize)
    const { rows, cols, totalSlots } = layout
    
    // 计算每个图片的宽度
    const imageWidth = Math.floor((config.maxWidth - (cols + 1) * config.spacing) / cols)
    
    // 如果提供了图片数据，根据图片实际高度计算容器高度
    let imageHeight = Math.floor(imageWidth * 0.75) // 默认4:3比例作为后备
    
    if (images && images.length > 0) {
      // 计算所有图片的平均宽高比
      let totalAspectRatio = 0
      let validImageCount = 0
      
      for (const image of images) {
        if (image.width && image.height && image.width > 0 && image.height > 0) {
          totalAspectRatio += image.width / image.height
          validImageCount++
        }
      }
      
      if (validImageCount > 0) {
        const averageAspectRatio = totalAspectRatio / validImageCount
        imageHeight = Math.floor(imageWidth / averageAspectRatio)
      }
    }
    
    // 计算画布尺寸
    const width = config.maxWidth
    const height = rows * imageHeight + (rows + 1) * config.spacing + 
      (config.showScoreSummary ? this.calculateScoreSummaryHeight(imageCount) : 0)
    
    return { width, height, layout }
  }

  /**
   * 计算分数汇总区域高度
   */
  static calculateScoreSummaryHeight(imageCount: number): number {
    const baseHeight = 80 // 标题和统计信息
    const itemHeight = 20 // 每个分数项的高度
    const itemsPerRow = 3 // 每行显示的分数项数量
    const rows = Math.ceil(imageCount / itemsPerRow)
    
    return baseHeight + rows * itemHeight + 40 // 额外边距
  }

  /**
   * 加载图片
   */
  private async loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error(`无法加载图片: ${src}`))
      
      img.src = src
    })
  }

  /**
   * 绘制单个图片
   */
  private drawImage(
    img: HTMLImageElement,
    x: number,
    y: number,
    width: number,
    height: number,
    index: number
  ): void {
    // 计算图片的原始宽高比
    const imgAspectRatio = img.naturalWidth / img.naturalHeight
    const containerAspectRatio = width / height
    
    let drawWidth = width
    let drawHeight = height
    let drawX = x
    let drawY = y
    
    // 等比缩放适应容器，保持图片比例不变形
    if (imgAspectRatio > containerAspectRatio) {
      // 图片更宽，以宽度为准
      drawHeight = width / imgAspectRatio
      drawY = y + (height - drawHeight) / 2
    } else {
      // 图片更高，以高度为准
      drawWidth = height * imgAspectRatio
      drawX = x + (width - drawWidth) / 2
    }
    
    // 绘制背景（如果图片不能完全填充容器）
    this.ctx.fillStyle = '#f8f9fa'
    this.ctx.fillRect(x, y, width, height)
    
    // 绘制图片
    this.ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight)
    
    // 绘制图片序号
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
    this.ctx.fillRect(x, y, 30, 25)
    this.ctx.fillStyle = '#ffffff'
    this.ctx.font = 'bold 14px Arial'
    this.ctx.textAlign = 'center'
    this.ctx.fillText(`${index + 1}`, x + 15, y + 18)
    this.ctx.textAlign = 'left' // 重置对齐方式
  }

  /**
   * 绘制空位占位符
   */
  private drawEmptySlot(
    x: number,
    y: number,
    width: number,
    height: number,
    index: number
  ): void {
    // 绘制空位背景
    this.ctx.fillStyle = '#f8f9fa'
    this.ctx.fillRect(x, y, width, height)
    
    // 绘制虚线边框
    this.ctx.strokeStyle = '#dee2e6'
    this.ctx.lineWidth = 2
    this.ctx.setLineDash([10, 5])
    this.ctx.strokeRect(x, y, width, height)
    this.ctx.setLineDash([]) // 重置虚线
    
    // 绘制空位标识
    this.ctx.fillStyle = '#6c757d'
    this.ctx.font = '16px Arial'
    this.ctx.textAlign = 'center'
    this.ctx.fillText('空位', x + width / 2, y + height / 2 - 10)
    
    // 绘制位置序号
    this.ctx.fillStyle = 'rgba(108, 117, 125, 0.7)'
    this.ctx.fillRect(x, y, 30, 25)
    this.ctx.fillStyle = '#ffffff'
    this.ctx.font = 'bold 14px Arial'
    this.ctx.textAlign = 'center'
    this.ctx.fillText(`${index + 1}`, x + 15, y + 18)
    this.ctx.textAlign = 'left' // 重置对齐方式
  }

  /**
   * 绘制数字标注
   */
  private drawCountLabel(
    gridX: number,
    gridY: number,
    gridWidth: number,
    gridHeight: number,
    count: number
  ): void {
    const score = this.calculateGridScore(count)
    this.drawCountLabelOnCanvas(this.ctx, gridX, gridY, gridWidth, gridHeight, score)
  }

  /**
   * 在指定画布上绘制数字标注
   */
  private drawCountLabelOnCanvas(
    ctx: CanvasRenderingContext2D,
    gridX: number,
    gridY: number,
    gridWidth: number,
    gridHeight: number,
    score: number
  ): void {
    ctx.save()
    
    // 设置字体样式 - 更大的字体以便在中央显示
    const fontSize = Math.min(gridWidth, gridHeight) * 0.2
    ctx.font = `bold ${fontSize}px Arial`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    
    const text = score.toString()
    
    // 计算中央位置
    const centerX = gridX + gridWidth / 2
    const centerY = gridY + gridHeight / 2
    
    // 绘制半透明背景圆形
    const textMetrics = ctx.measureText(text)
    const backgroundRadius = Math.max(textMetrics.width, fontSize) * 0.8
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
    ctx.beginPath()
    ctx.arc(centerX, centerY, backgroundRadius, 0, 2 * Math.PI)
    ctx.fill()
    
    // 绘制白色描边
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
    ctx.lineWidth = 3
    ctx.strokeText(text, centerX, centerY)
    
    // 绘制黄色文字填充
    ctx.fillStyle = '#ffd700' // 金黄色，更醒目
    ctx.fillText(text, centerX, centerY)
    
    ctx.restore()
  }

  /**
   * 在指定画布上绘制图片
   */
  private drawImageOnCanvas(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    width: number,
    height: number,
    index: number
  ): void {
    // 计算图片的原始宽高比
    const imgAspectRatio = img.naturalWidth / img.naturalHeight
    const containerAspectRatio = width / height
    
    let drawWidth = width
    let drawHeight = height
    let drawX = x
    let drawY = y
    
    // 等比缩放适应容器，保持图片比例不变形
    if (imgAspectRatio > containerAspectRatio) {
      // 图片更宽，以宽度为准
      drawHeight = width / imgAspectRatio
      drawY = y + (height - drawHeight) / 2
    } else {
      // 图片更高，以高度为准
      drawWidth = height * imgAspectRatio
      drawX = x + (width - drawWidth) / 2
    }
    
    // 绘制背景（如果图片不能完全填充容器）
    ctx.fillStyle = '#f8f9fa'
    ctx.fillRect(x, y, width, height)
    
    // 绘制图片（不裁剪，完整显示）
    ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight)
    
    // 绘制图片序号
    ctx.save()
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
    ctx.font = 'bold 14px Arial'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    
    const padding = 5
    const text = (index + 1).toString()
    const textMetrics = ctx.measureText(text)
    
    // 绘制背景
    ctx.fillRect(x + padding, y + padding, textMetrics.width + 6, 20)
    
    // 绘制文字
    ctx.fillStyle = 'white'
    ctx.fillText(text, x + padding + 3, y + padding + 3)
    
    ctx.restore()
  }

  /**
   * 在指定画布上绘制空位
   */
  private drawEmptySlotOnCanvas(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number
  ): void {
    ctx.save()
    
    // 绘制浅灰色背景
    ctx.fillStyle = '#f5f5f5'
    ctx.fillRect(x, y, width, height)
    
    // 绘制虚线边框
    ctx.strokeStyle = '#d0d0d0'
    ctx.lineWidth = 2
    ctx.setLineDash([5, 5])
    ctx.strokeRect(x, y, width, height)
    
    // 绘制"空位"文字
    ctx.fillStyle = '#999999'
    ctx.font = '16px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('空位', x + width / 2, y + height / 2)
    
    ctx.restore()
  }

  /**
   * 在指定画布上绘制带有总分数的空位
   */
  private drawTotalScoreSlotOnCanvas(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    totalScore: number
  ): void {
    ctx.save()
    
    // 绘制浅灰色背景
    ctx.fillStyle = '#f5f5f5'
    ctx.fillRect(x, y, width, height)
    
    // 绘制虚线边框
    ctx.strokeStyle = '#d0d0d0'
    ctx.lineWidth = 2
    ctx.setLineDash([5, 5])
    ctx.strokeRect(x, y, width, height)
    
    // 绘制"总分"标题
    ctx.fillStyle = '#666666'
    ctx.font = 'bold 16px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('总分', x + width / 2, y + height / 3)
    
    // 绘制总分数值，参考每组计分的样式
    const scoreText = totalScore.toString()
    const centerX = x + width / 2
    const centerY = y + height * 2 / 3
    
    // 设置字体样式，参考drawCountLabelOnCanvas
    const fontSize = Math.min(width, height) * 0.25 // 稍大一些以突出总分
    ctx.font = `bold ${fontSize}px Arial`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    
    // 绘制半透明背景圆形，参考每组计分样式
    const textMetrics = ctx.measureText(scoreText)
    const backgroundRadius = Math.max(textMetrics.width, fontSize) * 0.8
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
    ctx.beginPath()
    ctx.arc(centerX, centerY, backgroundRadius, 0, 2 * Math.PI)
    ctx.fill()
    
    // 绘制白色描边
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
    ctx.lineWidth = 3
    ctx.strokeText(scoreText, centerX, centerY)
    
    // 绘制红色填充（区别于每组计分的金黄色）
    ctx.fillStyle = '#dc2626' // 红色，突出总分
    ctx.fillText(scoreText, centerX, centerY)
    
    ctx.restore()
  }

  /**
   * 在图片上绘制总分信息
   */
  private drawTotalScoreOnImage(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    totalScore: number
  ): void {
    ctx.save()
    
    // 设置字体样式，参考 drawCountLabelOnCanvas
    const fontSize = Math.min(width, height) * 0.35 // 显著增大字体让总分更醒目
    ctx.font = `bold ${fontSize}px Arial`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    
    const text = totalScore.toString() // 只显示分数数字，不显示"总分"文字
    
    // 计算位置 - 显示在图片中心
    const centerX = x + width / 2
    const centerY = y + height / 2
    
    // 绘制白色描边
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
    ctx.lineWidth = 3
    ctx.strokeText(text, centerX, centerY)
    
    // 绘制红色填充，突出总分
    ctx.fillStyle = '#dc2626' // 红色，区别于每组计分的金黄色
    ctx.fillText(text, centerX, centerY)
    
    ctx.restore()
  }

  /**
   * 绘制文本标注
   */
  private drawAnnotation(annotation: TextAnnotation): void {
    const { text, x, y, fontSize, color, fontFamily, fontWeight, backgroundColor, rotation } = annotation
    
    this.ctx.save()
    
    // 应用旋转
    if (rotation && rotation !== 0) {
      this.ctx.translate(x, y)
      this.ctx.rotate((rotation * Math.PI) / 180)
      this.ctx.translate(-x, -y)
    }
    
    // 设置字体
    this.ctx.font = `${fontWeight || 'normal'} ${fontSize}px ${fontFamily}`
    
    // 绘制背景
    if (backgroundColor) {
      const textMetrics = this.ctx.measureText(text)
      const padding = 5
      
      this.ctx.fillStyle = backgroundColor
      this.ctx.fillRect(
        x - padding,
        y - fontSize - padding,
        textMetrics.width + padding * 2,
        fontSize + padding * 2
      )
    }
    
    // 绘制文本
    this.ctx.fillStyle = color
    this.ctx.fillText(text, x, y)
    
    this.ctx.restore()
  }

  /**
   * 绘制分数汇总
   */
  private drawScoreSummary(
    scoreSummary: ScoreSummary,
    startY: number,
    canvasWidth: number
  ): void {
    const padding = 20
    
    // 绘制标题
    this.ctx.fillStyle = '#000000'
    this.ctx.font = 'bold 18px Arial'
    this.ctx.fillText('分数汇总', padding, startY + 25)
    
    // 绘制统计信息
    this.ctx.font = '14px Arial'
    const statsY = startY + 50
    
    this.ctx.fillText(`总图片数: ${scoreSummary.totalImages}`, padding, statsY)
    this.ctx.fillText(`总分数: ${scoreSummary.totalScore}`, padding + 150, statsY)
    this.ctx.fillText(`平均分数: ${scoreSummary.averageScore.toFixed(1)}`, padding + 300, statsY)
    
    // 绘制详细分数列表
    let currentY = statsY + 30
    const itemsPerRow = 3
    const itemWidth = (canvasWidth - padding * 2) / itemsPerRow
    
    scoreSummary.imageScores.forEach((score, index) => {
      const row = Math.floor(index / itemsPerRow)
      const col = index % itemsPerRow
      
      const x = padding + col * itemWidth
      const y = currentY + row * 20
      
      const displayName = score.fileName.length > 15 
        ? score.fileName.substring(0, 15) + '...' 
        : score.fileName
      
      this.ctx.fillText(`${score.index}. ${displayName} (${score.score}分)`, x, y)
    })
  }

  /**
   * 拼接图片 - 生成多个独立的3x3拼接图
   */
  async combineImages(
    images: ImageData[],
    config: CombineConfig,
    annotations: TextAnnotation[] = []
  ): Promise<Blob[]> {
    if (images.length === 0) {
      throw new Error('没有图片需要拼接')
    }

    // 计算总分数：基础分数 × 总图片数量
    const totalScore = this.calculateTotalScore(images.length)

    // 将图片分组，每9张一组
    const groups: ImageData[][] = []
    for (let i = 0; i < images.length; i += 9) {
      groups.push(images.slice(i, i + 9))
    }
    
    this.reportProgress(0, groups.length + 1, '开始处理...')
    
    const results: Blob[] = []
    
    // 为每个组生成独立的拼接图
    for (let groupIndex = 0; groupIndex < groups.length; groupIndex++) {
      const group = groups[groupIndex]
      const groupImageCount = group.length
      const isLastGroup = groupIndex === groups.length - 1
      
      this.reportProgress(groupIndex + 1, groups.length + 1, `处理第 ${groupIndex + 1}/${groups.length} 组...`)
      
      // 为当前组创建独立的画布
      const blob = await this.createSingleGridBlob(group, config, annotations, groupImageCount, isLastGroup, totalScore)
      results.push(blob)
    }
    
    this.reportProgress(groups.length + 1, groups.length + 1, '完成所有拼接图生成')
    
    return results
  }

  /**
   * 为单个网格创建Blob
   */
  private async createSingleGridBlob(
    images: ImageData[],
    config: CombineConfig,
    annotations: TextAnnotation[],
    imageCount: number,
    isLastGroup: boolean = false,
    totalScore: number = 0
  ): Promise<Blob> {
    // 计算3x3网格的布局
    let gridCols, gridRows
    if (imageCount <= 3) {
      gridCols = imageCount
      gridRows = 1
    } else if (imageCount <= 6) {
      gridCols = 3
      gridRows = 2
    } else {
      gridCols = 3
      gridRows = 3
    }
    
    // 计算单个图片尺寸
    const imageWidth = Math.floor((config.maxWidth - (gridCols + 1) * config.spacing) / gridCols)
    
    // 根据图片实际高度计算容器高度
    let imageHeight = Math.floor(imageWidth * 0.75) // 默认4:3比例作为后备
    
    if (images && images.length > 0) {
      // 计算当前组图片的平均宽高比
      let totalAspectRatio = 0
      let validImageCount = 0
      
      for (const image of images) {
        if (image.width && image.height && image.width > 0 && image.height > 0) {
          totalAspectRatio += image.width / image.height
          validImageCount++
        }
      }
      
      if (validImageCount > 0) {
        const averageAspectRatio = totalAspectRatio / validImageCount
        imageHeight = Math.floor(imageWidth / averageAspectRatio)
      }
    }
    
    // 计算画布尺寸
    const canvasWidth = gridCols * imageWidth + (gridCols + 1) * config.spacing
    const canvasHeight = gridRows * imageHeight + (gridRows + 1) * config.spacing
    
    // 创建临时画布
    const tempCanvas = document.createElement('canvas')
    const tempCtx = tempCanvas.getContext('2d')!
    
    tempCanvas.width = canvasWidth
    tempCanvas.height = canvasHeight
    
    // 填充背景
    tempCtx.fillStyle = config.backgroundColor
    tempCtx.fillRect(0, 0, canvasWidth, canvasHeight)
    
    // 绘制图片
    for (let i = 0; i < imageCount; i++) {
      const row = Math.floor(i / gridCols)
      const col = i % gridCols
      
      const x = config.spacing + col * (imageWidth + config.spacing)
      const y = config.spacing + row * (imageHeight + config.spacing)
      
      const image = images[i]
      try {
        const img = await this.loadImage(image.preview)
        this.drawImageOnCanvas(tempCtx, img, x, y, imageWidth, imageHeight, i)
        
        // 如果是最后一张图片且是最后一组且图片数量是3的倍数，在图片上叠加总分
        if (isLastGroup && i === imageCount - 1 && imageCount % 3 === 0) {
          this.drawTotalScoreOnImage(tempCtx, x, y, imageWidth, imageHeight, totalScore)
        }
      } catch (error) {
        console.error(`处理图片 ${image.fileName} 失败:`, error)
        // 绘制错误占位符
        tempCtx.fillStyle = '#f0f0f0'
        tempCtx.fillRect(x, y, imageWidth, imageHeight)
        tempCtx.fillStyle = '#666666'
        tempCtx.font = '12px Arial'
        tempCtx.textAlign = 'center'
        tempCtx.fillText('加载失败', x + imageWidth / 2, y + imageHeight / 2)
        tempCtx.textAlign = 'left'
      }
    }
    
    // 绘制空位（如果需要）
    if (imageCount < 9) {
      for (let i = imageCount; i < 9; i++) {
        const row = Math.floor(i / gridCols)
        const col = i % gridCols
        
        const x = config.spacing + col * (imageWidth + config.spacing)
        const y = config.spacing + row * (imageHeight + config.spacing)
        
        // 如果是最后一个拼接图且是第一个空位，显示总分数
        if (isLastGroup && i === imageCount) {
          this.drawTotalScoreSlotOnCanvas(tempCtx, x, y, imageWidth, imageHeight, totalScore)
        } else {
          this.drawEmptySlotOnCanvas(tempCtx, x, y, imageWidth, imageHeight)
        }
      }
    }
    
    // 绘制数字标注
    const gridWidth = gridCols * imageWidth + (gridCols - 1) * config.spacing
    const gridHeight = gridRows * imageHeight + (gridRows - 1) * config.spacing
    const gridX = config.spacing
    const gridY = config.spacing
    
    // 计算当前组的分数：基础分数 × 当前组图片数量
    const gridScore = this.calculateGridScore(imageCount)
    this.drawCountLabelOnCanvas(tempCtx, gridX, gridY, gridWidth, gridHeight, gridScore)
    
    // 转换为Blob
    return new Promise((resolve, reject) => {
      tempCanvas.toBlob((blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('无法生成图片'))
        }
      }, 'image/png', 0.9)
    })
  }

  /**
   * 生成分数汇总
   */
  generateScoreSummary(images: ImageData[]): ScoreSummary {
    // 使用新的分数计算逻辑：基础分数 × 总图片数量
    const totalScore = this.calculateTotalScore(images.length)
    const averageScore = images.length > 0 ? this.baseScore : 0
    
    return {
      totalImages: images.length,
      totalScore,
      averageScore,
      imageScores: images.map((image, index) => ({
        imageId: image.id,
        index: index + 1,
        fileName: image.fileName,
        score: this.baseScore, // 每张图片的基础分数
        position: index,
        annotated: false
      }))
    }
  }

  /**
   * 预览拼接效果
   */
  async previewCombination(
    images: ImageData[],
    config: CombineConfig,
    annotations: TextAnnotation[] = [],
    maxPreviewSize: number = 800
  ): Promise<string> {
    // 创建临时画布用于预览
    const tempCanvas = document.createElement('canvas')
    const tempProcessor = new ImageProcessor(tempCanvas, this.baseScore)
    
    // 计算预览尺寸
    const { width, height } = ImageProcessor.calculateCanvasSize(images.length, config, images)
    const scale = Math.min(maxPreviewSize / width, maxPreviewSize / height, 1)
    
    // 调整配置以适应预览尺寸
    const previewConfig: CombineConfig = {
      ...config,
      maxWidth: Math.floor(config.maxWidth * scale),
      spacing: Math.floor(config.spacing * scale)
    }
    
    // 调整标注尺寸
    const previewAnnotations = annotations.map(ann => ({
      ...ann,
      x: Math.floor(ann.x * scale),
      y: Math.floor(ann.y * scale),
      fontSize: Math.floor(ann.fontSize * scale)
    }))
    
    try {
      const blobs = await tempProcessor.combineImages(images, previewConfig, previewAnnotations)
      // 返回第一个拼接图的预览
      return URL.createObjectURL(blobs[0])
    } catch (error) {
      console.error('生成预览失败:', error)
      throw error
    }
  }

  /**
   * 获取画布数据URL
   */
  getDataURL(format: string = 'image/png', quality: number = 0.9): string {
    return this.canvas.toDataURL(format, quality)
  }

  /**
   * 清理资源
   */
  cleanup(): void {
    // 清理画布
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
  }

  /**
   * 获取画布实例
   */
  getCanvas(): HTMLCanvasElement {
    return this.canvas
  }
}