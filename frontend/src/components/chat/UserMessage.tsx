import type { Message } from "../../types/chat";

export function UserMessage({ message }: { message: Message }) {
  return (
    <div className="msg-row msg-row--user">
      <div className="msg-bubble msg-bubble--user">{message.content}</div>
    </div>
  );
}
