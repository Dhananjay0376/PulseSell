export interface Product {
  id: string;
  name: string;
  price: string;
  desc: string;
}

export interface FunctionCallArg {
  name: string;
  args: Record<string, any>;
}

export interface ChatMessage {
  id: string;
  sender: "bot" | "visitor";
  text: string;
  timestamp: string;
  badge?: string;
  functionCalls?: FunctionCallArg[] | null;
}
