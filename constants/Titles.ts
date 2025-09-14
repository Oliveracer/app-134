export const PAGE_TITLES = {
  HOME: 'Life Wallet',
  DATA: 'Data',
  BROWSER: 'Browser',
  RANKING: 'Ranking',
  NFT: 'NFT Gallery'
} as const;

// 全局 Title 高度配置
export const TITLE_HEIGHT_CONFIG = {
  paddingTop: 0,
  paddingBottom: 5,        // 控制下方漏出高度 (越小漏出越少)
  paddingHorizontal: 20,
  minHeight: 35,          // 控制上方总高度 (越大上方越高) - 从55减少到35
};