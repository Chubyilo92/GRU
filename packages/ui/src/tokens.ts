import tokens from '../../../design/tokens.json';

/**
 * The only colours and fonts (CLAUDE.md "Look"). Read straight from design/tokens.json,
 * so the app and the pictures cannot drift apart.
 */
export const colour = tokens.colour;

export const font = {
  /** Inter for text (loaded from @expo-google-fonts/inter). */
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  /** Archivo Black for the logo and big titles only. */
  display: 'ArchivoBlack_400Regular',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;
