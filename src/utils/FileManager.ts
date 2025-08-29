import type { ImageData, ValidationResult } from '../types'

export class FileManager {
  private static readonly SUPPORTED_FORMATS = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  private static readonly MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
  private static readonly MAX_FILES = 100

  /**
   * 验证单个文件
   */
  static validateFile(file: File): ValidationResult {
    const errors: string[] = []
    const warnings: string[] = []

    // 检查文件类型
    if (!this.SUPPORTED_FORMATS.includes(file.type)) {
      errors.push(`不支持的文件格式: ${file.type}。支持的格式: JPG, PNG, WebP`)
    }

    // 检查文件大小
    if (file.size > this.MAX_FILE_SIZE) {
      errors.push(`文件过大: ${this.formatFileSize(file.size)}。最大支持: ${this.formatFileSize(this.MAX_FILE_SIZE)}`)
    }

    // 检查文件名
    if (file.name.length > 100) {
      warnings.push('文件名过长，建议缩短文件名')
    }

    // 检查特殊字符
    if (/[<>:"/\\|?*]/.test(file.name)) {
      warnings.push('文件名包含特殊字符，可能影响导出')
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    }
  }

  /**
   * 验证文件列表
   */
  static validateFiles(files: File[]): ValidationResult {
    const errors: string[] = []
    const warnings: string[] = []

    // 检查文件数量
    if (files.length === 0) {
      errors.push('请至少选择一个文件')
    }

    if (files.length > this.MAX_FILES) {
      errors.push(`文件数量过多: ${files.length}。最大支持: ${this.MAX_FILES}`)
    }

    // 检查重复文件名
    const fileNames = files.map(f => f.name)
    const duplicates = fileNames.filter((name, index) => fileNames.indexOf(name) !== index)
    if (duplicates.length > 0) {
      warnings.push(`发现重复文件名: ${duplicates.join(', ')}`)
    }

    // 验证每个文件
    files.forEach((file, index) => {
      const validation = this.validateFile(file)
      if (!validation.isValid) {
        errors.push(`文件 ${index + 1} (${file.name}): ${validation.errors.join(', ')}`)
      }
      warnings.push(...validation.warnings.map(w => `文件 ${index + 1} (${file.name}): ${w}`))
    })

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    }
  }

  /**
   * 创建图片预览
   */
  static async createPreview(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      
      reader.onload = (e) => {
        const result = e.target?.result
        if (typeof result === 'string') {
          resolve(result)
        } else {
          reject(new Error('无法生成预览'))
        }
      }
      
      reader.onerror = () => {
        reject(new Error('读取文件失败'))
      }
      
      reader.readAsDataURL(file)
    })
  }

  /**
   * 获取图片尺寸
   */
  static async getImageDimensions(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      const url = URL.createObjectURL(file)
      
      img.onload = () => {
        URL.revokeObjectURL(url)
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight
        })
      }
      
      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('无法读取图片尺寸'))
      }
      
      img.src = url
    })
  }

  /**
   * 处理文件上传
   */
  static async processFiles(files: File[]): Promise<ImageData[]> {
    const validation = this.validateFiles(files)
    if (!validation.isValid) {
      throw new Error(`文件验证失败: ${validation.errors.join(', ')}`)
    }

    const imageDataList: ImageData[] = []
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      
      try {
        const [preview, dimensions] = await Promise.all([
          this.createPreview(file),
          this.getImageDimensions(file)
        ])
        
        const imageData: ImageData = {
          id: `img_${Date.now()}_${i}`,
          file,
          fileName: file.name,
          size: file.size,
          preview,
          width: dimensions.width,
          height: dimensions.height,
          score: 0, // 默认分数
          index: i,
          uploadTime: new Date()
        }
        
        imageDataList.push(imageData)
      } catch (error) {
        console.error(`处理文件 ${file.name} 失败:`, error)
        throw new Error(`处理文件 ${file.name} 失败`)
      }
    }
    
    return imageDataList
  }

  /**
   * 格式化文件大小
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B'
    
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  /**
   * 计算总文件大小
   */
  static getTotalSize(files: ImageData[]): number {
    return files.reduce((total, file) => total + file.size, 0)
  }

  /**
   * 按文件名排序
   */
  static sortByName(files: ImageData[], ascending: boolean = true): ImageData[] {
    return [...files].sort((a, b) => {
      const comparison = a.fileName.localeCompare(b.fileName)
      return ascending ? comparison : -comparison
    })
  }

  /**
   * 按文件大小排序
   */
  static sortBySize(files: ImageData[], ascending: boolean = true): ImageData[] {
    return [...files].sort((a, b) => {
      const comparison = a.size - b.size
      return ascending ? comparison : -comparison
    })
  }

  /**
   * 按上传时间排序
   */
  static sortByUploadTime(files: ImageData[], ascending: boolean = true): ImageData[] {
    return [...files].sort((a, b) => {
      const comparison = a.uploadTime.getTime() - b.uploadTime.getTime()
      return ascending ? comparison : -comparison
    })
  }

  /**
   * 过滤文件
   */
  static filterFiles(files: ImageData[], query: string): ImageData[] {
    if (!query.trim()) return files
    
    const lowerQuery = query.toLowerCase()
    return files.filter(file => 
      file.fileName.toLowerCase().includes(lowerQuery)
    )
  }

  /**
   * 生成唯一文件名
   */
  static generateUniqueFileName(baseName: string, existingNames: string[]): string {
    let counter = 1
    let newName = baseName
    
    while (existingNames.includes(newName)) {
      const lastDotIndex = baseName.lastIndexOf('.')
      if (lastDotIndex === -1) {
        newName = `${baseName}_${counter}`
      } else {
        const nameWithoutExt = baseName.substring(0, lastDotIndex)
        const extension = baseName.substring(lastDotIndex)
        newName = `${nameWithoutExt}_${counter}${extension}`
      }
      counter++
    }
    
    return newName
  }

  /**
   * 清理资源
   */
  static cleanup(files: ImageData[]): void {
    files.forEach(file => {
      if (file.preview && file.preview.startsWith('blob:')) {
        URL.revokeObjectURL(file.preview)
      }
    })
  }
}