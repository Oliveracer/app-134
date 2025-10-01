// C2C 相关工具函数和类型定义

export interface VerificationStatus {
    isVerified: boolean;
    status: 'pending' | 'approved' | 'rejected' | 'not_submitted';
    message?: string;
}

export interface KycFileMeta {
    id: string;
    url: string;
    filename: string;
    size: number;
    mimeType: string;
}

export interface KycAssetInput {
    uri: string;
    type: string;
    name: string;
}

export class ApiError extends Error {
    constructor(
        message: string,
        public status?: number,
        public code?: string
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

// 获取验证状态
export const fetchVerificationStatus = async (address: string): Promise<VerificationStatus> => {
    try {
        // 模拟API调用
        console.log('Fetching verification status for:', address);

        // 这里应该调用实际的API
        // const response = await fetch(`/api/verification/status/${address}`);
        // const data = await response.json();

        // 临时返回模拟数据
        return {
            isVerified: false,
            status: 'not_submitted',
            message: '未提交身份验证'
        };
    } catch (error) {
        console.error('Error fetching verification status:', error);
        throw new ApiError('获取验证状态失败', 500, 'FETCH_ERROR');
    }
};

// 提交身份信息
export const submitIdentityInfo = async (
    address: string,
    name: string,
    idNumber: string,
    frontImageMeta: KycFileMeta,
    backImageMeta: KycFileMeta
): Promise<{ success: boolean; message: string }> => {
    try {
        console.log('Submitting identity info:', {
            address,
            name,
            idNumber,
            frontImageMeta,
            backImageMeta
        });

        // 这里应该调用实际的API
        // const response = await fetch('/api/verification/submit', {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify({
        //     address,
        //     name,
        //     idNumber,
        //     frontImageMeta,
        //     backImageMeta
        //   })
        // });

        // 模拟成功响应
        return {
            success: true,
            message: '身份信息提交成功，请等待审核'
        };
    } catch (error) {
        console.error('Error submitting identity info:', error);
        throw new ApiError('提交身份信息失败', 500, 'SUBMIT_ERROR');
    }
};

// 上传KYC图片
export const uploadKycImages = async (
    images: KycAssetInput[]
): Promise<KycFileMeta[]> => {
    try {
        console.log('Uploading KYC images:', images);

        // 这里应该调用实际的图片上传API
        // const formData = new FormData();
        // images.forEach((image, index) => {
        //   formData.append(`image_${index}`, {
        //     uri: image.uri,
        //     type: image.type,
        //     name: image.name
        //   } as any);
        // });

        // const response = await fetch('/api/upload/kyc', {
        //   method: 'POST',
        //   body: formData,
        //   headers: {
        //     'Content-Type': 'multipart/form-data'
        //   }
        // });

        // 模拟上传成功响应
        const mockMetas: KycFileMeta[] = images.map((image, index) => ({
            id: `mock_id_${index}`,
            url: image.uri,
            filename: image.name,
            size: 1024 * 1024, // 1MB
            mimeType: image.type
        }));

        return mockMetas;
    } catch (error) {
        console.error('Error uploading KYC images:', error);
        throw new ApiError('上传图片失败', 500, 'UPLOAD_ERROR');
    }
};

// 获取商户申请状态
export const fetchMerchantApplicationStatus = async (address: string): Promise<{
    hasApplied: boolean;
    status: 'pending' | 'approved' | 'rejected' | 'not_applied';
    applicationId?: string;
}> => {
    try {
        console.log('Fetching merchant application status for:', address);

        // 模拟API调用
        return {
            hasApplied: false,
            status: 'not_applied'
        };
    } catch (error) {
        console.error('Error fetching merchant application status:', error);
        throw new ApiError('获取商户申请状态失败', 500, 'FETCH_MERCHANT_ERROR');
    }
};

// 提交商户申请
export const submitMerchantApplication = async (
    address: string,
    businessInfo: {
        businessName: string;
        businessType: string;
        contactInfo: string;
        description: string;
    }
): Promise<{ success: boolean; message: string; applicationId?: string }> => {
    try {
        console.log('Submitting merchant application:', {
            address,
            businessInfo
        });

        // 模拟成功响应
        return {
            success: true,
            message: '商户申请提交成功，请等待审核',
            applicationId: 'mock_application_id'
        };
    } catch (error) {
        console.error('Error submitting merchant application:', error);
        throw new ApiError('提交商户申请失败', 500, 'SUBMIT_MERCHANT_ERROR');
    }
};
