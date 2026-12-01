import * as Haptics from 'expo-haptics';

/**
 * Rung phản hồi nhẹ khi hoàn thành thao tác quan trọng (đồng ý kết nối, check-in).
 */
export function hapticSuccess(): void {
  try {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  } catch {
    // Bỏ qua nếu thiết bị hoặc môi trường không hỗ trợ rung phản hồi.
  }
}

/**
 * Rung nhẹ khi thao tác tương tác nhanh (gửi tin nhắn).
 */
export function hapticLight(): void {
  try {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  } catch {
    // Bỏ qua nếu thiết bị hoặc môi trường không hỗ trợ rung phản hồi.
  }
}
