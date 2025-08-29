import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type { AppState, ImageData, CombineConfig, TextAnnotation, ScoreSummary } from '../types'

// 默认拼接配置
const defaultCombineConfig: CombineConfig = {
  mode: 'auto',
  gridSize: 3,
  spacing: 10,
  backgroundColor: '#ffffff',
  maxWidth: 1200,
  showImageNumbers: true,
  showScoreSummary: true,
  scoreSummaryPosition: 'bottom',
  autoScoreConfig: {
    mode: 'uniform',
    baseScore: 100,
    increment: 0
  }
}

// 默认分数汇总
const defaultScoreSummary: ScoreSummary = {
  totalImages: 0,
  totalScore: 0,
  averageScore: 0,
  imageScores: []
}

export const useAppStore = create<AppState>()(devtools(
  (set, get) => ({
    // 初始状态
    files: [],
    currentGroup: 0,
    uploadProgress: 0,
    combineConfig: defaultCombineConfig,
    annotations: [],
    scoreSummary: defaultScoreSummary,
    showScoreSummary: true,
    currentStep: 'upload',
    isProcessing: false,
    annotationMode: false,
    autoScoreEnabled: true,
    processedImages: [],

    // Actions
    setFiles: (files: ImageData[]) => {
      set({ files }, false, 'setFiles')
      // 自动更新分数汇总
      get().updateScoreSummary()
    },

    addFiles: (newFiles: ImageData[]) => {
      const currentFiles = get().files
      const updatedFiles = [...currentFiles, ...newFiles]
      set({ files: updatedFiles }, false, 'addFiles')
      get().updateScoreSummary()
    },

    removeFile: (id: string) => {
      const files = get().files.filter(file => file.id !== id)
      set({ files }, false, 'removeFile')
      get().updateScoreSummary()
    },

    updateFile: (id: string, updates: Partial<ImageData>) => {
      const files = get().files.map(file => 
        file.id === id ? { ...file, ...updates } : file
      )
      set({ files }, false, 'updateFile')
      get().updateScoreSummary()
    },

    setCurrentStep: (step: AppState['currentStep']) => {
      set({ currentStep: step }, false, 'setCurrentStep')
    },

    setCombineConfig: (config: Partial<CombineConfig>) => {
      const currentConfig = get().combineConfig
      set({ 
        combineConfig: { ...currentConfig, ...config } 
      }, false, 'setCombineConfig')
    },

    addAnnotation: (annotation: TextAnnotation) => {
      const annotations = [...get().annotations, annotation]
      set({ annotations }, false, 'addAnnotation')
    },

    updateAnnotation: (id: string, updates: Partial<TextAnnotation>) => {
      const annotations = get().annotations.map(annotation => 
        annotation.id === id ? { ...annotation, ...updates } : annotation
      )
      set({ annotations }, false, 'updateAnnotation')
    },

    removeAnnotation: (id: string) => {
      const annotations = get().annotations.filter(annotation => annotation.id !== id)
      set({ annotations }, false, 'removeAnnotation')
    },

    setScoreSummary: (summary: ScoreSummary) => {
      set({ scoreSummary: summary }, false, 'setScoreSummary')
    },

    setProcessedImages: (images: Blob[]) => {
      set({ processedImages: images }, false, 'setProcessedImages')
    },

    setUploadProgress: (progress: number) => {
      set({ uploadProgress: progress }, false, 'setUploadProgress')
    },

    setIsProcessing: (processing: boolean) => {
      set({ isProcessing: processing }, false, 'setIsProcessing')
    },

    setAnnotationMode: (mode: boolean) => {
      set({ annotationMode: mode }, false, 'setAnnotationMode')
    },

    setAutoScoreEnabled: (enabled: boolean) => {
      set({ autoScoreEnabled: enabled }, false, 'setAutoScoreEnabled')
    },

    // 更新分数汇总的辅助方法
    updateScoreSummary: () => {
      const files = get().files
      const totalImages = files.length
      const totalScore = files.reduce((sum, file) => sum + file.score, 0)
      const averageScore = totalImages > 0 ? totalScore / totalImages : 0
      
      const imageScores = files.map((file, index) => ({
        imageId: file.id,
        index: file.index || index + 1,
        fileName: file.file.name,
        score: file.score,
        position: index + 1,
        annotated: file.annotated || false
      }))

      const scoreSummary: ScoreSummary = {
        totalImages,
        totalScore,
        averageScore,
        imageScores
      }

      set({ scoreSummary }, false, 'updateScoreSummary')
    },

    reset: () => {
      set({
        files: [],
        currentGroup: 0,
        uploadProgress: 0,
        combineConfig: defaultCombineConfig,
        annotations: [],
        scoreSummary: defaultScoreSummary,
        showScoreSummary: true,
        currentStep: 'upload',
        isProcessing: false,
        annotationMode: false,
        autoScoreEnabled: true,
        processedImages: []
      }, false, 'reset')
    }
  }),
  {
    name: 'image-scoring-store'
  }
))