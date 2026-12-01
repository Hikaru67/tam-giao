import { StyleSheet } from 'react-native';
import { Animated } from 'react-native';
import { render } from '@testing-library/react-native';
import { Skeleton, SkeletonText } from './skeleton.js';

describe('Skeleton (Native)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('render với accessibilityRole="progressbar", nhãn từ prop label và testID', async () => {
    const { getByRole, getByLabelText, getByTestId, unmount } = await render(
      <Skeleton testID="profile-skeleton" label="Đang tải hồ sơ" />,
    );

    expect(getByRole('progressbar')).toBeTruthy();
    expect(getByLabelText('Đang tải hồ sơ')).toBeTruthy();
    expect(getByTestId('profile-skeleton').props.accessibilityRole).toBe('progressbar');

    await unmount();
  });

  it('ưu tiên accessibilityLabel trực tiếp nếu được truyền', async () => {
    const { getByLabelText, unmount } = await render(
      <Skeleton label="Nhãn mặc định" accessibilityLabel="Nhãn tuỳ chỉnh" />,
    );

    expect(getByLabelText('Nhãn tuỳ chỉnh')).toBeTruthy();

    await unmount();
  });

  it('SkeletonText render mặc định 3 dòng, cao 14px và dòng cuối dài 60%', async () => {
    const { getAllByRole, unmount } = await render(<SkeletonText />);

    const lines = getAllByRole('progressbar');
    expect(lines).toHaveLength(3);
    expect(StyleSheet.flatten(lines[0]?.props.style)).toEqual(
      expect.objectContaining({ height: 14, width: '100%' }),
    );
    expect(StyleSheet.flatten(lines[1]?.props.style)).toEqual(
      expect.objectContaining({ height: 14, width: '100%' }),
    );
    expect(StyleSheet.flatten(lines[2]?.props.style)).toEqual(
      expect.objectContaining({ height: 14, width: '60%' }),
    );

    await unmount();
  });

  it('SkeletonText render đúng số dòng được truyền qua prop lines', async () => {
    const { getAllByRole, unmount } = await render(<SkeletonText lines={4} />);

    const lines = getAllByRole('progressbar');
    expect(lines).toHaveLength(4);
    expect(StyleSheet.flatten(lines[3]?.props.style)).toEqual(
      expect.objectContaining({ height: 14, width: '60%' }),
    );

    await unmount();
  });

  it('dùng useNativeDriver: true và dừng animation khi unmount', async () => {
    const timingSpy = jest.spyOn(Animated, 'timing');
    const startSpy = jest.fn();
    const stopSpy = jest.fn();
    jest.spyOn(Animated, 'loop').mockReturnValue({
      start: startSpy,
      stop: stopSpy,
      reset: jest.fn(),
    });

    const { unmount } = await render(<Skeleton label="Đang tải" />);

    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ useNativeDriver: true }),
    );
    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(stopSpy).not.toHaveBeenCalled();

    await unmount();
    expect(stopSpy).toHaveBeenCalledTimes(1);
  });
});
