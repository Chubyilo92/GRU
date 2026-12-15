import { render, screen } from '@testing-library/react-native';
import { Skia } from '@shopify/react-native-skia';
import { SamCanvas } from '@grumani/avatar/skia';

/** ARCHITECTURE-RULES 9.4: if the drawing engine fails, the bundled flat picture for that day and base shows instead. */
describe('Sam can always be drawn', () => {
  it('draws with Skia normally', async () => {
    await render(<SamCanvas testID="sam" state={{ base: 'm', day: 12 }} height={200} />);
    expect(screen.getByTestId('sam')).toBeTruthy();
    expect(screen.queryByTestId('sam-fallback')).toBeNull();
  });

  it('shows the flat picture when Skia cannot read the drawing', async () => {
    const spy = jest.spyOn(Skia.SVG, 'MakeFromString').mockImplementation(() => {
      throw new Error('broken');
    });
    await render(<SamCanvas testID="sam2" state={{ base: 'f', day: 3 }} height={200} />);
    expect(screen.getByTestId('sam2-fallback')).toBeTruthy();
    expect(screen.getByLabelText('Sam')).toBeTruthy();
    spy.mockRestore();
  });

  it('shows the flat picture when the item is unknown, never a blank space', async () => {
    await render(<SamCanvas testID="sam3" state={{ base: 'm', day: 20, wearing: { hat: 'Not a hat' } }} height={200} />);
    expect(screen.getByTestId('sam3-fallback')).toBeTruthy();
  });
});
