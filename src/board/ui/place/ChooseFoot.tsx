/**
 * The foot of a place visit's choice, the same on every template: Choose (the one commit), Leave
 * and the note on leaving. It stays in view at the foot of the sheet while the choices scroll
 * (cold playtest 11, must fix 1: Choose sat under the time line at 1440 by 900 while the outline
 * said "choose one"). The needs-you target (`data-needs="visit"`, clock/needsDom.ts) is the
 * choices until one is picked, then this Choose: the choices give the mark up by `picked`.
 */
import type { JSX } from "solid-js";
import { t } from "../lang";
import { StampButton, TabButton } from "../../../ui/parts";

/** The needs-you mark for a group of choices: on it until something is picked. */
export const choicesNeed = (picked: boolean): "visit" | undefined => (picked ? undefined : "visit");

export function ChooseFoot(props: { picked: boolean; why: string | null; onChoose: () => void; onLeave: () => void; children: JSX.Element }): JSX.Element {
  return (
    <div class="bp-foot" data-testid="bp-foot">
      <div class="bp-actions">
        <StampButton onClick={() => props.onChoose()} why={props.why} data-testid="bp-choose" data-needs={props.picked ? "visit" : undefined}>
          {props.children}
        </StampButton>
        <TabButton onClick={() => props.onLeave()} data-testid="bp-leave">{t("boardend.place.leave")}</TabButton>
      </div>
      <p class="small">{t("boardend.visit.leaveNote")}</p>
    </div>
  );
}
