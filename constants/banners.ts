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
      id: 'kyc-airdrop',
      image: require('../assets/activities/1.png'),
      title: '参与KYC，领取Life空投',
      description: '完成KYC认证，即可获得Life代币空投资格。早期参与者将获得额外奖励，限时活动不容错过！',
      buttonText: '立即参与',
      link: 'https://life-mainnet.com/kyc',
    },
    {
      id: 'nft-launch',
      image: require('../assets/activities/2.png'),
      title: 'Life NFT首发',
      description: '限量版Life创世NFT系列即将发布，持有者将享受独家权益、治理投票权和生态收益分红。',
      buttonText: '了解详情',
      link: 'https://life-mainnet.com/nft',
    },
    {
      id: 'hardware-wallet',
      image: require('../assets/activities/3.png'),
      title: '硬件钱包即将发售',
      description: 'Life官方硬件钱包即将上线，军工级安全芯片，支持多链资产管理，预售享受限时优惠。',
      buttonText: '预约购买',
      link: 'https://life-mainnet.com/hardware-wallet',
    },
  ];
  
  // 调整后的图片尺寸配置（更适合手机端全屏展示）
  export const BANNER_IMAGE_SIZES = {
    '1x': { width: 375, height: 160 },  // 适配375px宽度手机（如iPhone SE/8）
    '2x': { width: 750, height: 320 },  // 2倍视网膜屏
    '3x': { width: 1125, height: 480 }, // 3倍视网膜屏
  };
      