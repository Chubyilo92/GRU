export { ChatScreen, PRIVACY_SEEN_KEY } from './ChatScreen';
export { ChatList, ChatBeforeBirth } from './ChatList';
export { BlockedPage } from './BlockedPage';
import { forgetGifs } from './GifSheet';
import { forgetChat as forgetChatData } from './useChat';
/** Only for tests and for an account that is gone: nothing of the chat stays in this phone's memory. */
export function forgetChat(): void {
  forgetChatData();
  forgetGifs();
}
