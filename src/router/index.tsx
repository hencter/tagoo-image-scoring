import { createBrowserRouter, Navigate } from 'react-router-dom'
import Layout from '../components/Layout'
import UploadPage from '../pages/UploadPage'
import PreviewPage from '../pages/PreviewPage'
import ProcessPage from '../pages/ProcessPage'
import ExportPage from '../pages/ExportPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        index: true,
        element: <Navigate to="/upload" replace />
      },
      {
        path: 'upload',
        element: <UploadPage />
      },
      {
        path: 'preview',
        element: <PreviewPage />
      },
      {
        path: 'process',
        element: <ProcessPage />
      },
      {
        path: 'export',
        element: <ExportPage />
      }
    ]
  }
])