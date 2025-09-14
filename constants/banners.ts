// 活动横幅数据
export interface BannerData {
  id: string;
  image: string;
  title: string;
  description: string;
  buttonText?: string;
  link?: string;
}

// 活动横幅数据
export const ACTIVITY_BANNERS: BannerData[] = [
  {
    id: 'backup-wallet',
    image: require('../assets/img/safe1.png'),
    title: '备份钱包，确保资产安全',
    description: '及时备份您的钱包助记词，确保资产安全。建议定期备份并妥善保管。',
    buttonText: '立即备份',
    link: 'backup',
  },
  {
    id: 'exclusive-benefits',
    image: require('../assets/img/lun2.png'),
    title: '专属福利来袭',
    description: '完成KYC认证, 100枚Lif代币直接领! 仅限前80万用户, 先完成先得!',
    buttonText: 'GO',
    link: 'https://life-mainnet.com/kyc',
  },
  {
    id: 'lif-genesis-nft',
    image: require('../assets/img/6903.png'),
    title: '限量版 Lif 创世 NFT',
    description: '解锁平台特权身份,畅享智能健康与生态优先权',
    buttonText: 'GO >',
    link: 'nft',
  },
];

// 调整后的图片尺寸配置（更适合手机端全屏展示）
export const BANNER_IMAGE_SIZES = {
  '1x': { width: 375, height: 160 },  // 适配375px宽度手机（如iPhone SE/8）
  '2x': { width: 750, height: 320 },  // 2倍视网膜屏
  '3x': { width: 1125, height: 480 }, // 3倍视网膜屏
};
