const https = require('https');

const RPC_URL = 'https://eth-mainnet.nodereal.io/v1/bc4858ae8bae4cc5a4282149cb76b860';

console.log('🔍 简单RPC连通性测试');
console.log(`📍 URL: ${RPC_URL}`);
console.log('─'.repeat(60));

// 测试1: 基本连接测试
function testBasicConnection() {
    return new Promise((resolve, reject) => {
        const url = new URL(RPC_URL);

        const options = {
            hostname: url.hostname,
            port: url.port || 443,
            path: url.pathname,
            method: 'GET',
            timeout: 5000
        };

        console.log('🧪 测试1: 基本HTTP连接');
        console.log(`   主机: ${options.hostname}`);
        console.log(`   路径: ${options.path}`);

        const req = https.request(options, (res) => {
            console.log(`   ✅ HTTP状态码: ${res.statusCode}`);
            console.log(`   📋 响应头: ${JSON.stringify(res.headers, null, 2)}`);

            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                console.log(`   📄 响应内容: ${data.substring(0, 200)}...`);
                resolve({ statusCode: res.statusCode, data });
            });
        });

        req.on('error', (error) => {
            console.log(`   ❌ 连接错误: ${error.message}`);
            reject(error);
        });

        req.on('timeout', () => {
            console.log(`   ❌ 连接超时`);
            req.destroy();
            reject(new Error('连接超时'));
        });

        req.end();
    });
}

// 测试2: RPC调用测试
function testRPCCall() {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify({
            jsonrpc: '2.0',
            method: 'eth_blockNumber',
            params: [],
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
                'Content-Length': Buffer.byteLength(postData),
                'User-Agent': 'RPC-Test/1.0'
            },
            timeout: 10000
        };

        console.log('\n🧪 测试2: RPC方法调用');
        console.log(`   请求数据: ${postData}`);

        const req = https.request(options, (res) => {
            console.log(`   ✅ HTTP状态码: ${res.statusCode}`);

            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                console.log(`   📄 响应数据: ${data}`);

                try {
                    const result = JSON.parse(data);
                    if (result.error) {
                        console.log(`   ❌ RPC错误: ${JSON.stringify(result.error, null, 2)}`);
                    } else if (result.result) {
                        console.log(`   ✅ RPC成功: ${result.result}`);
                    } else {
                        console.log(`   ❓ 未知响应格式: ${JSON.stringify(result, null, 2)}`);
                    }
                    resolve(result);
                } catch (error) {
                    console.log(`   ❌ JSON解析失败: ${error.message}`);
                    reject(error);
                }
            });
        });

        req.on('error', (error) => {
            console.log(`   ❌ 请求错误: ${error.message}`);
            reject(error);
        });

        req.on('timeout', () => {
            console.log(`   ❌ 请求超时`);
            req.destroy();
            reject(new Error('请求超时'));
        });

        req.write(postData);
        req.end();
    });
}

// 运行测试
async function runTests() {
    try {
        await testBasicConnection();
        await testRPCCall();
    } catch (error) {
        console.log(`\n❌ 测试失败: ${error.message}`);
    }

    console.log('\n' + '─'.repeat(60));
    console.log('🏁 测试完成');
}

runTests();
