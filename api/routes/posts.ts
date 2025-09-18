/**
 * 发帖功能相关的API路由
 * 处理帖子的创建、获取、删除等操作
 */
import { Router, type Request, type Response } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

const router = Router()

// 配置multer用于文件上传
const storage = multer.memoryStorage()
const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB限制
  },
  fileFilter: (req, file, cb) => {
    // 支持的文件类型
    const allowedTypes = /jpeg|jpg|png|gif|mp4|mov|avi|wmv/
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase())
    const mimetype = allowedTypes.test(file.mimetype)
    
    if (mimetype && extname) {
      return cb(null, true)
    } else {
      cb(new Error('不支持的文件类型'))
    }
  }
})

// 模拟数据存储（实际项目中应使用数据库）
interface Post {
  id: string
  content: string
  mediaFiles: Array<{
    id: string
    type: 'image' | 'video'
    url: string
    filename: string
  }>
  createdAt: string
  updatedAt: string
}

let posts: Post[] = []
let postIdCounter = 1

/**
 * 发布帖子
 * POST /api/posts
 */
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { content, mediaFiles = [] } = req.body
    
    // 验证内容
    if (!content || content.trim().length === 0) {
      res.status(400).json({
        success: false,
        message: '帖子内容不能为空'
      })
      return
    }
    
    if (content.length > 1000) {
      res.status(400).json({
        success: false,
        message: '帖子内容不能超过1000字符'
      })
      return
    }
    
    // 验证媒体文件数量
    if (mediaFiles.length > 9) {
      res.status(400).json({
        success: false,
        message: '最多只能上传9个媒体文件'
      })
      return
    }
    
    // 创建新帖子
    const newPost: Post = {
      id: String(postIdCounter++),
      content: content.trim(),
      mediaFiles: mediaFiles || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    posts.unshift(newPost) // 新帖子放在最前面
    
    res.status(201).json({
      success: true,
      message: '帖子发布成功',
      data: newPost
    })
  } catch (error) {
    console.error('发布帖子失败:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

/**
 * 媒体文件上传
 * POST /api/posts/upload
 */
router.post('/upload', upload.array('files', 9), async (req: Request, res: Response): Promise<void> => {
  try {
    const files = req.files as Express.Multer.File[]
    
    if (!files || files.length === 0) {
      res.status(400).json({
        success: false,
        message: '没有上传文件'
      })
      return
    }
    
    // 确保uploads目录存在
    const uploadsDir = path.join(process.cwd(), 'uploads')
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true })
    }
    
    const uploadedFiles = []
    
    for (const file of files) {
      // 生成唯一文件名
      const timestamp = Date.now()
      const randomStr = Math.random().toString(36).substring(2, 15)
      const ext = path.extname(file.originalname)
      const filename = `${timestamp}_${randomStr}${ext}`
      const filepath = path.join(uploadsDir, filename)
      
      // 保存文件
      fs.writeFileSync(filepath, file.buffer)
      
      // 判断文件类型
      const isVideo = /\.(mp4|mov|avi|wmv)$/i.test(file.originalname)
      
      uploadedFiles.push({
        id: `${timestamp}_${randomStr}`,
        type: isVideo ? 'video' : 'image',
        url: `/uploads/${filename}`,
        filename: file.originalname,
        size: file.size
      })
    }
    
    res.status(200).json({
      success: true,
      message: '文件上传成功',
      data: uploadedFiles
    })
  } catch (error) {
    console.error('文件上传失败:', error)
    res.status(500).json({
      success: false,
      message: '文件上传失败'
    })
  }
})

/**
 * 获取帖子列表
 * GET /api/posts
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 10 } = req.query
    const pageNum = parseInt(page as string)
    const limitNum = parseInt(limit as string)
    
    // 分页计算
    const startIndex = (pageNum - 1) * limitNum
    const endIndex = startIndex + limitNum
    
    const paginatedPosts = posts.slice(startIndex, endIndex)
    
    res.status(200).json({
      success: true,
      data: {
        posts: paginatedPosts,
        pagination: {
          currentPage: pageNum,
          totalPages: Math.ceil(posts.length / limitNum),
          totalPosts: posts.length,
          hasNext: endIndex < posts.length,
          hasPrev: pageNum > 1
        }
      }
    })
  } catch (error) {
    console.error('获取帖子列表失败:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

/**
 * 获取单个帖子详情
 * GET /api/posts/:id
 */
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    
    const post = posts.find(p => p.id === id)
    
    if (!post) {
      res.status(404).json({
        success: false,
        message: '帖子不存在'
      })
      return
    }
    
    res.status(200).json({
      success: true,
      data: post
    })
  } catch (error) {
    console.error('获取帖子详情失败:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

/**
 * 删除帖子
 * DELETE /api/posts/:id
 */
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    
    const postIndex = posts.findIndex(p => p.id === id)
    
    if (postIndex === -1) {
      res.status(404).json({
        success: false,
        message: '帖子不存在'
      })
      return
    }
    
    // 删除帖子关联的媒体文件
    const post = posts[postIndex]
    const uploadsDir = path.join(process.cwd(), 'uploads')
    
    post.mediaFiles.forEach(media => {
      const filepath = path.join(uploadsDir, path.basename(media.url))
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath)
      }
    })
    
    // 从数组中删除帖子
    posts.splice(postIndex, 1)
    
    res.status(200).json({
      success: true,
      message: '帖子删除成功'
    })
  } catch (error) {
    console.error('删除帖子失败:', error)
    res.status(500).json({
      success: false,
      message: '服务器内部错误'
    })
  }
})

export default router