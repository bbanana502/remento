import { Platform, ViewStyle } from 'react-native';

export const colors = {
  brand: '#5B3FD6',
  brandDark: '#4329B8',
  brandSoft: '#8B74EC',
  lavender: '#F3F0FF',
  lavenderStrong: '#E4DDFF',
  bg: '#FFFFFF',
  bgMuted: '#FAF9FE',
  text: '#1C1A29',
  textSub: '#5E5A73',
  textMuted: '#9894AB',
  border: '#ECE9F5',
  danger: '#E5484D',
  success: '#2E9E6A',
  warning: '#E8A13A',
  grass: ['#EEEBF8', '#CFC4FA', '#A28CF0', '#7A5EE3', '#5B3FD6'],
  relation: {
    ally: '#5B3FD6',
    rival: '#E5484D',
    love: '#E0559B',
    family: '#2E9E6A',
    etc: '#9894AB',
  } as Record<string, string>,
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

export const shadow: ViewStyle = Platform.select<ViewStyle>({
  ios: {
    shadowColor: '#2A1D6B',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  android: { elevation: 2 },
  default: {},
}) as ViewStyle;

export const typeLabel = (t: string) =>
  ({ movie: '영화', drama: '드라마', webtoon: '웹툰', book: '도서' } as Record<string, string>)[t] ?? t;
