import axios from 'axios';

/**
 * LLM配置接口
 */
export interface LLMConfig {
  provider: string;
  apiKey: string;
  baseUrl: string;
  model: string;
}

/**
 * 配置接口
 */
export interface Config {
  sourceDir: string;
  collectors: string[];
  companies: string[];
  llm?: LLMConfig;
  port?: number;
}

/**
 * API响应接口
 */
export interface ApiResponse {
  success: boolean;
  message: string;
  errors?: string[];
}

export interface DirectorySelectionResponse {
  success: boolean;
  directory?: string;
  cancelled?: boolean;
  message?: string;
}

const API_BASE_URL = '/api';

/**
 * 获取配置
 */
export async function getConfig(): Promise<Config> {
  const response = await axios.get<Config>(`${API_BASE_URL}/config`);
  return response.data;
}

/**
 * 保存配置
 */
export async function saveConfig(config: Config): Promise<ApiResponse> {
  const response = await axios.post<ApiResponse>(`${API_BASE_URL}/config`, config);
  return response.data;
}

/**
 * 打开本机目录选择器
 */
export async function selectSourceDirectory(): Promise<DirectorySelectionResponse> {
  const response = await axios.post<DirectorySelectionResponse>(
    `${API_BASE_URL}/config/select-source-directory`
  );
  return response.data;
}
