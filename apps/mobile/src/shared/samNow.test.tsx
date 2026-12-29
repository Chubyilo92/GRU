import { careView } from './careFake';
import { samNow } from './samNow';

/** Never again (owner, 29 Dec): a sleeping Sam says nothing. He stood under "Sam's asleep" asking for food. */
describe("Sam's latest picture and line, from one function", () => {
  it('awake: his line and his drawing as the server gave them', () => {
    const v = careView();
    const now = samNow(v);
    expect(now.line).toBe(v.line);
    expect(now.occupant.drawing.still).toBe(false);
    expect(now.occupant).toMatchObject({ companionId: v.groupId, name: v.name, journeyType: 'grumani' });
  });

  it("before the jobs open (4am to 7am, \"Sam's asleep\") he stands still and says nothing, whatever his mood's line is", () => {
    const v = careView({ day: { ...careView().day, phase: 'early' }, line: 'Is it food time? It feels like food time.' });
    const now = samNow(v);
    expect(now.line).toBe('…');
    expect(now.occupant.drawing.still).toBe(true);
  });

  it('with everyone away he is asleep too', () => {
    const now = samNow(careView({ sam: { ...careView().sam, frozen: true }, jobs: [] }));
    expect(now.line).toBe('…');
    expect(now.occupant.drawing.still).toBe(true);
  });
});
