import { StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../theme';

export const authStyles = StyleSheet.create({
  container: { flexGrow: 1, padding: spacing.xxl, justifyContent: 'center' },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logo: { fontSize: 34, fontWeight: '900', color: colors.brand, letterSpacing: -0.5 },
  tagline: { marginTop: 6, color: colors.textSub, fontSize: 14 },
  title: { marginTop: 36, fontSize: 20, fontWeight: '800', color: colors.text },
  label: { marginTop: spacing.lg, marginBottom: 6, fontSize: 13, fontWeight: '700', color: colors.text },
  input: {
    height: 50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgMuted,
    paddingHorizontal: spacing.lg,
    fontSize: 15,
    color: colors.text,
  },
  error: { color: colors.danger, marginTop: spacing.md, fontSize: 13 },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.xl, gap: spacing.md },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  dividerText: { color: colors.textMuted, fontSize: 12 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
  footerText: { color: colors.textSub, fontSize: 14 },
  link: { color: colors.brand, fontWeight: '700', fontSize: 14, marginLeft: 6 },
  hint: { marginTop: spacing.md, fontSize: 12, color: colors.textMuted, textAlign: 'center', lineHeight: 18 },
});
