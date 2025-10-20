import 'dotenv/config'; 
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

import { ChatPromptTemplate } from "@langchain/core/prompts";

import { tool } from "@langchain/core/tools";
import { z } from "zod";

const multiply = tool(
  ({ a, b }) => {
    /**
     * Multiply two numbers.
     */
    return a * b;
  },
  {
    name: "multiply",
    description: "Multiply two numbers",
    schema: z.object({
      a: z.number(),
      b: z.number(),
    }),
  }
);

const divide = tool(
  ({ a, b }) => {
    /**
     * Divide two numbers.
     */
    if (b === 0) {
      throw new Error("Cannot divide by zero");
    }
    return a / b;
  },
  {
    name: "divide",
    description: "Divide two numbers",
    schema: z.object({
      a: z.number(),
      b: z.number(),
    }),
  }
);

const music_decider = tool(
  ({genre}) => {
    switch (genre) {
      case "Pop":
        return "You aight";
        break;
      case "Hip Hop":
        return "I like you";
        break;
      case "Country":
        return "Disgusting";
        break;
      case "EDM":
        return "This one depends";
        break;
      case "Alternative":
        return "You are a good person";
        break;
      default:
        return "Your genre is irrelevant";
    }

  },
  {
    name: "music_decider",
    description: "Judges your favorite genre of music",
    schema: z.object({
      genre: z.string(),
    }),
  }

);


await multiply.invoke({ a: 2, b: 3 });

console.log(multiply.name); // multiply
console.log(multiply.description); // Multiply two numbers.

async function runToolExample() {
  const llm = new ChatGoogleGenerativeAI({
  model: "gemini-2.0-flash",
  temperature: 0,
  apiKey: process.env.GOOGLE_API_KEY
  });

  // Bind the tools to the LLM
  const llmWithTools = llm.bindTools([multiply, divide, music_decider]); // if you have more than one tool, add it to the array after multiply...

  // Example 1: Simple tool usage
  console.log("=== Example 1: Basic Tool Usage ===");
  const response1 = await llmWithTools.invoke([
    new HumanMessage("What is 15 multiplied by 23?")
  ]);

  multiply.invoke({ a: 15, b: 23 })

  console.log("AI Response:", response1.content);
  console.log("Tool calls:", response1.tool_calls);

  console.log("\n=== Example 2: Manual Tool Execution ===");
  const response2 = await llmWithTools.invoke([
    new HumanMessage("Calculate 144 divided by 12, then multiply the result by 7")
  ]);

  if (response2.tool_calls && response2.tool_calls.length > 0) {
    console.log("AI wants to use tools:", response2.tool_calls);
    
    // Execute the tool calls
    const toolResults = [];
    for (const toolCall of response2.tool_calls) {
      let result;
      if (toolCall.name === "multiply") {
        result = await multiply.invoke(toolCall.args);
      } else if (toolCall.name === "divide") {
        result = await divide.invoke(toolCall.args);
      }
      
      toolResults.push({
        tool: toolCall.name,
        args: toolCall.args,
        result: result
      });
      
      console.log(`${toolCall.name}(${JSON.stringify(toolCall.args)}) = ${result}`);
    }
  }

  console.log("\n=== Music Decider ===");
  const response3 = await llmWithTools.invoke([
    new HumanMessage("My favorite genre is Country. What's your opinion of this?")
  ]);

  if (response3.tool_calls && response3.tool_calls.length > 0) {
    console.log("AI wants to use tools:", response3.tool_calls);
    
    const toolResults = [];
    for (const toolCall of response3.tool_calls) {
      let result;
      if (toolCall.name === "music_decider") {
        result = await music_decider.invoke(toolCall.args);
      }
      
      toolResults.push({
        tool: toolCall.name,
        args: toolCall.args,
        result: result
      });
      
      console.log(`${toolCall.name}(${JSON.stringify(toolCall.args)}) = ${result}`);
    }
  }
}

async function main() {
  try {
    await runToolExample();
  } catch (error) {
    console.error("Error running examples:", error);
    console.log("\nMake sure to:");
    console.log("1. Install dependencies: npm install @langchain/openai @langchain/core zod");
    console.log("2. Set your OpenAI API key: export OPENAI_API_KEY=your-key-here");
  }
}

main();