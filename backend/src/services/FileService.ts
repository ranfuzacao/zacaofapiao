import * as fs from 'fs';
import * as path from 'path';

/**
 * 文件服务
 * 负责文件和目录操作
 * 
 * 验证需求: 4.1 - 为每个归集人创建目录
 */
export class FileService {
  /**
   * 创建归集人目录结构
   * 
   * @param baseDir 基础目录路径（源目录）
   * @param collectors 归集人列表
   * @returns 是否创建成功
   */
  async createDirectoryStructure(
    baseDir: string,
    collectors: string[]
  ): Promise<boolean> {
    try {
      // 验证基础目录是否存在
      if (!fs.existsSync(baseDir)) {
        console.error(`基础目录不存在: ${baseDir}`);
        return false;
      }

      // 为每个归集人创建目录
      for (const collector of collectors) {
        const collectorDir = path.join(baseDir, collector);
        
        // 创建归集人目录（如果不存在）
        if (!fs.existsSync(collectorDir)) {
          fs.mkdirSync(collectorDir, { recursive: true });
          console.log(`创建归集人目录: ${collectorDir}`);
        } else {
          console.log(`归集人目录已存在，复用: ${collectorDir}`);
        }
      }

      return true;
    } catch (error) {
      console.error('创建目录结构失败:', error);
      return false;
    }
  }

  /**
   * 移动发票到目标目录
   * 
   * @param source 源文件路径
   * @param collectorDir 归集人目录
   * @param folderName 子文件夹名称（已处理+日期 或 发票号码重复+日期）
   * @returns 是否移动成功
   */
  async moveInvoice(
    source: string,
    collectorDir: string,
    folderName: string
  ): Promise<string | null> {
    try {
      if (!fs.existsSync(source)) {
        console.error(`源文件不存在: ${source}`);
        return null;
      }

      const targetDir = path.join(collectorDir, folderName);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const fileName = path.basename(source);
      const targetPath = path.join(targetDir, fileName);

      fs.renameSync(source, targetPath);
      console.log(`文件移动成功: ${source} -> ${targetPath}`);

      return targetPath;
    } catch (error) {
      console.error(`文件移动失败: ${source}`, error);
      return null;
    }
  }
}
