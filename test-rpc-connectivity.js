const https = require('https');

// 要测试的RPC URL
const RPC_URL = 'https://eth-mainnet/v1/bc4858ae8bae4cc5a4282149cb76b860';

// 测试RPC连通性的函数
async function testRPCConnectivity() {
    console.log('🔍 开始测试以太坊RPC连通性...');
    console.log(`📍 RPC URL: ${RPC_URL}`);
    console.log('─'.repeat(80));

    const tests = [
        {
            name: '获取最新区块号',
            method: 'eth_blockNumber',
            params: []
        },
        {
            name: '获取网络ID',
            method: 'net_version',
            params: []
        },
        {
            name: '获取链ID',
            method: 'eth_chainId',
            params: []
        },
        {
            name: '获取Gas价格',
            method: 'eth_gasPrice',
            params: []
        },
        {
            name: '获取同步状态',
            method: 'eth_syncing',
            params: []
        }
    ];

    for (const test of tests) {
        try {
            console.log(`\n🧪 测试: ${test.name}`);

            const result = await makeRPCCall(test.method, test.params);

            if (result.error) {
                console.log(`❌ 失败: ${result.error.message || result.error.code || '未知错误'}`);
                console.log(`   错误详情: ${JSON.stringify(result.error, null, 2)}`);
            } else if (result.result !== undefined) {
                console.log(`✅ 成功: ${JSON.stringify(result.result, null, 2)}`);
            } else {
                console.log(`❌ 失败: 响应格式异常`);
                console.log(`   完整响应: ${JSON.stringify(result, null, 2)}`);
            }
        } catch (error) {
            console.log(`❌ 网络错误: ${error.message}`);
        }
    }

    // 测试获取特定区块信息
    try {
        console.log(`\n🧪 测试: 获取最新区块信息`);
        const blockNumberResult = await makeRPCCall('eth_blockNumber', []);
        if (blockNumberResult.result) {
            const latestBlockNumber = blockNumberResult.result;
            const blockInfo = await makeRPCCall('eth_getBlockByNumber', [latestBlockNumber, false]);
            if (blockInfo.result) {
                console.log(`✅ 最新区块信息:`);
                console.log(`   区块号: ${parseInt(latestBlockNumber, 16)}`);
                console.log(`   时间戳: ${new Date(parseInt(blockInfo.result.timestamp, 16) * 1000).toLocaleString()}`);
                console.log(`   交易数量: ${blockInfo.result.transactions.length}`);
                console.log(`   Gas使用: ${parseInt(blockInfo.result.gasUsed, 16).toLocaleString()}`);
            }
        }
    } catch (error) {
        console.log(`❌ 获取区块信息失败: ${error.message}`);
    }

    console.log('\n' + '─'.repeat(80));
    console.log('🏁 RPC连通性测试完成');
}

// 发送RPC请求的函数
function makeRPCCall(method, params) {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify({
            jsonrpc: '2.0',
            method: method,
            params: params,
            id: 1
        });

        const url = new URL(RPC_URL);
        const options = {
            hostname: url.hostname,
            port: url.port || 443,
            path: url.pathname,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData)
            },
            timeout: 10000 // 10秒超时
        };

        const req = https.request(options, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    console.log(`📡 HTTP状态码: ${res.statusCode}`);
                    console.log(`📡 响应头: ${JSON.stringify(res.headers, null, 2)}`);
                    console.log(`📡 响应数据: ${data.substring(0, 500)}${data.length > 500 ? '...' : ''}`);

                    const result = JSON.parse(data);
                    resolve(result);
                } catch (error) {
                    console.log(`📡 原始响应数据: ${data}`);
                    reject(new Error(`JSON解析错误: ${error.message}`));
                }
            });
        });

        req.on('error', (error) => {
            reject(new Error(`请求错误: ${error.message}`));
        });

        req.on('timeout', () => {
            req.destroy();
            reject(new Error('请求超时'));
        });

        req.write(postData);
        req.end();
    });
}

// 运行测试
testRPCConnectivity().catch(console.error);
