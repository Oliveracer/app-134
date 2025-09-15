// NFT SVG 图标常量
export const NFT_SVG = `
<svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="gradient1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#6DCEAE;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#18AD53;stop-opacity:1" />
    </linearGradient>
    <linearGradient id="gradient2" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#89E6C7;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#6DCEAE;stop-opacity:1" />
    </linearGradient>
  </defs>
  
  <!-- 背景圆形 -->
  <circle cx="60" cy="60" r="58" fill="url(#gradient1)" stroke="#18AD53" stroke-width="2"/>
  
  <!-- 主要V形图案 -->
  <path d="M60 20 L40 80 L60 100 L80 80 Z" fill="url(#gradient2)" stroke="#FFFFFF" stroke-width="2"/>
  
  <!-- 顶部钻石 -->
  <path d="M60 20 L50 30 L60 40 L70 30 Z" fill="#FFFFFF" stroke="#18AD53" stroke-width="1"/>
  
  <!-- 装饰性线条 -->
  <path d="M45 70 L60 85 L75 70" stroke="#FFFFFF" stroke-width="2" fill="none"/>
  <path d="M50 75 L60 90 L70 75" stroke="#FFFFFF" stroke-width="1" fill="none"/>
  
  <!-- 底部装饰 -->
  <circle cx="60" cy="95" r="3" fill="#FFFFFF"/>
  <circle cx="50" cy="90" r="2" fill="#FFFFFF"/>
  <circle cx="70" cy="90" r="2" fill="#FFFFFF"/>
</svg>
`;
