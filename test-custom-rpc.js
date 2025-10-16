const https = require('https');

// 可能的域名组合
const POSSIBLE_DOMAINS = [
    'https://rpc.ankr.com/eth-mainnet/v1/bc4858ae8bae4cc5a4282149cb76b860',
    'https://eth-mainnet.rpc.ankr.com/v1/bc4858ae8bae4cc5a4282149cb76b860',
    'https://mainnet.ankr.com/v1/bc4858ae8bae4cc5a4282149cb76b860',
    'https://api.ankr.com/eth-mainnet/v1/bc4858ae8bae4cc5a4282149cb76b860',
    'https://eth-mainnet.ankr.com/v1/bc4858ae8bae4cc5a4282149cb76b860',
    'https://mainnet.infura.io/v3/bc4858ae8bae4cc5a4282149cb76b860',
    'https://eth-mainnet.alchemyapi.io/v2/bc4858ae8bae4cc5a4282149cb76b860',
    'https://eth-mainnet.g.alchemy.com/v2/bc4858ae8bae4cc5a4282149cb76b860'
];

console.log('🔍 测试可能的RPC端点组合');
console.log('📍 API Key: bc4858ae8bae4cc5a4282149cb76b860');
console.log('─'.repeat(80));

async function testRPCUrl(url) {
    return new Promise((resolve) => {
        const urlObj = new URL(url);
        const options = {
            hostname: urlObj.hostname,
            port: urlObj.port || 443,
            path: urlObj.pathname,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(JSON.stringify({
                    jsonrpc: '2.0',
                    method: 'eth_blockNumber',
                    params: [],
                    id: 1
                }))
            },
            timeout: 5000
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    const result = JSON.parse(data);
                    if (result.error) {
                        console.log(`❌ ${url}`);
                        console.log(`   错误: ${result.error.message || result.error.code}`);
                    } else if (result.result) {
                        console.log(`✅ ${url}`);
                        console.log(`   成功: 区块号 ${parseInt(result.result, 16)}`);
                        resolve({ success: true, url, result: result.result });
                    } else {
                        console.log(`❓ ${url}`);
                        console.log(`   未知响应: ${data.substring(0, 100)}...`);
                    }
                } catch (error) {
                    console.log(`❌ ${url}`);
                    console.log(`   JSON解析失败: ${error.message}`);
                }
                resolve({ success: false, url });
            });
        });

        req.on('error', (error) => {
            console.log(`❌ ${url}`);
            console.log(`   连接错误: ${error.message}`);
            resolve({ success: false, url, error: error.message });
        });

        req.on('timeout', () => {
            console.log(`❌ ${url}`);
            console.log(`   连接超时`);
            req.destroy();
            resolve({ success: false, url, error: 'timeout' });
        });

        req.write(JSON.stringify({
            jsonrpc: '2.0',
            method: 'eth_blockNumber',
            params: [],
            id: 1
        }));
        req.end();
    });
}

async function runTests() {
    const results = [];

    for (const url of POSSIBLE_DOMAINS) {
        const result = await testRPCUrl(url);
        results.push(result);
        await new Promise(resolve => setTimeout(resolve, 1000)); // 延迟1秒避免请求过快
    }

    console.log('\n' + '─'.repeat(80));
    console.log('📊 测试结果汇总:');

    const successful = results.filter(r => r.success);
    if (successful.length > 0) {
        console.log(`\n✅ 找到 ${successful.length} 个可用的端点:`);
        successful.forEach(r => {
            console.log(`   ${r.url}`);
        });
    } else {
        console.log('\n❌ 没有找到可用的端点');
        console.log('\n💡 建议:');
        console.log('   1. 检查API密钥是否正确');
        console.log('   2. 确认服务提供商是否支持此格式');
        console.log('   3. 尝试其他RPC服务提供商');
    }

    console.log('\n🏁 测试完成');
}

runTests().catch(console.error);
