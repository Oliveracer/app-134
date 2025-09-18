import { Router, Request, Response } from 'express';

const router = Router();

// 页面切换状态存储（实际项目中应使用数据库）
const pageStates: { [userId: string]: string } = {};

// 获取用户的页面状态
router.get('/page-state/:userId', (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const currentState = pageStates[userId] || 'square';
    
    res.json({
      success: true,
      data: {
        currentPage: currentState,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('获取页面状态失败:', error);
    res.status(500).json({
      success: false,
      error: '获取页面状态失败'
    });
  }
});

// 保存用户的页面状态
router.post('/page-state/:userId', (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { currentPage } = req.body;
    
    if (!currentPage || !['square', 'page3'].includes(currentPage)) {
      return res.status(400).json({
        success: false,
        error: '无效的页面状态'
      });
    }
    
    pageStates[userId] = currentPage;
    
    res.json({
      success: true,
      data: {
        currentPage,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('保存页面状态失败:', error);
    res.status(500).json({
      success: false,
      error: '保存页面状态失败'
    });
  }
});

// 获取广场页面数据
router.get('/data', (req: Request, res: Response) => {
  try {
    // 模拟广场页面数据
    const squareData = {
      posts: [
        {
          id: '1',
          title: '欢迎来到广场',
          content: '这里是广场页面的内容区域',
          author: 'System',
          timestamp: new Date().toISOString(),
          likes: 0,
          comments: 0
        },
        {
          id: '2',
          title: '页面切换功能',
          content: '点击Home_icon_13按钮可以切换到page3',
          author: 'Admin',
          timestamp: new Date().toISOString(),
          likes: 5,
          comments: 2
        }
      ],
      stats: {
        totalPosts: 2,
        totalUsers: 100,
        onlineUsers: 25
      }
    };
    
    res.json({
      success: true,
      data: squareData
    });
  } catch (error) {
    console.error('获取广场数据失败:', error);
    res.status(500).json({
      success: false,
      error: '获取广场数据失败'
    });
  }
});

// 用户交互统计
router.post('/interaction', (req: Request, res: Response) => {
  try {
    const { userId, action, targetId } = req.body;
    
    if (!userId || !action) {
      return res.status(400).json({
        success: false,
        error: '缺少必要参数'
      });
    }
    
    // 记录用户交互（实际项目中应保存到数据库）
    console.log(`用户交互记录: 用户${userId} 执行了${action}操作`, targetId ? `目标: ${targetId}` : '');
    
    res.json({
      success: true,
      data: {
        recorded: true,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('记录用户交互失败:', error);
    res.status(500).json({
      success: false,
      error: '记录用户交互失败'
    });
  }
});

export default router;