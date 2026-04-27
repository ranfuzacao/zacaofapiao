/**
 * 规范化发票分类
 * 去除LLM返回的原始分类中的税收分类编码前缀
 * 例如: "*餐饮服务*餐饮服务" -> "餐饮服务"
 *       "*现代服务*技术服务费" -> "技术服务费"
 */
export function normalizeCategory(rawCategory: string): string {
  if (!rawCategory) return '未分类';

  const lastStarIndex = rawCategory.lastIndexOf('*');
  if (lastStarIndex >= 0) {
    const normalized = rawCategory.substring(lastStarIndex + 1).trim();
    return normalized || rawCategory;
  }

  return rawCategory;
}
