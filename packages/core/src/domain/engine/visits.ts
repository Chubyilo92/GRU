import type { JourneyType } from '@grumani/config';

/**
 * ARCHITECTURE-RULES 8b.4: who may visit whom, in one place. **Empty today: nobody visits anybody**, and nothing in
 * the app asks. When visiting is designed (a Youmani in a Grumani's room), the owner decides the rule and only this
 * function changes. A visitor can never change anything in the host's care; that is not a question for this rule.
 */
export interface VisitParty {
  companionId: string;
  journeyType: JourneyType;
}

export function mayVisit(_visitor: VisitParty, _host: VisitParty): boolean {
  return false;
}
