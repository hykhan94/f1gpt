import OpenAI from "openai";
import { DataAPIClient } from "@datastax/astra-db-ts";

const {
  ASTRA_DB_NAMESPACE,
  ASTRA_DB_COLLECTION,
  ASTRA_DB_API_ENDPOINT,
  ASTRA_DB_APPLICATION_TOKEN,
  OPENAI_API_KEY,
} = process.env;

const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
});

const client = new DataAPIClient(ASTRA_DB_APPLICATION_TOKEN);
const db = client.db(ASTRA_DB_API_ENDPOINT, { namespace: ASTRA_DB_NAMESPACE });

export async function POST(req: Request) {
  console.log("API route called");

  try {
    const body = await req.json();
    console.log("Request body:", body);

    const { messages } = body;

    if (!messages || !Array.isArray(messages)) {
      throw new Error("Messages array is required");
    }

    const latestMessage = messages[messages.length - 1]?.content;
    console.log("Latest message:", latestMessage);

    if (!latestMessage || typeof latestMessage !== "string") {
      throw new Error("Invalid or missing latest message");
    }

    let docContext = "";

    // Get embeddings and search documents
    try {
      const embedding = await openai.embeddings.create({
        model: "text-embedding-3-small",
        input: latestMessage,
        encoding_format: "float",
      });

      const collection = await db.collection(ASTRA_DB_COLLECTION);
      const cursor = collection.find(null, {
        sort: { $vector: embedding.data[0].embedding },
        limit: 5,
      });

      const documents = await cursor.toArray();
      const docsMap = documents?.map((doc) => doc.text.slice(0, 1000));
      docContext = JSON.stringify(docsMap);
      console.log("Found documents:", documents.length);
    } catch (dbError) {
      console.error("Error querying db:", dbError);
      docContext = "";
    }

    const systemMessage = {
      role: "system" as const,
      content: `You are an AI assistant who knows everything about Formula One. Use the below context to augment what you know about Formula One racing. The context will provide you with the most recent page data from wikipedia, the official F1 website and others. If the context doesn't include the information you need answer based on your existing knowledge and don't mention the source of your information or what the context does or doesn't include. Format responses using markdown where applicable and don't return images.
      ---------
      START CONTEXT
      ${docContext}
      END CONTEXT
      ---------
      `,
    };

    // Prepare messages for OpenAI (system message + conversation history)
    const openAIMessages = [systemMessage, ...messages];
    console.log("Sending to OpenAI:", openAIMessages.length, "messages");

    // Create streaming response
    const stream = await openai.chat.completions.create({
      model: "gpt-4",
      messages: openAIMessages,
      stream: true,
      temperature: 0.7,
    });

    console.log("OpenAI stream created");

    // Create a TransformStream to convert OpenAI format to useChat format
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content;
            if (content) {
              // Format for useChat hook
              const formatted = `0:"${content
                .replace(/"/g, '\\"')
                .replace(/\n/g, "\\n")}"\n`;
              controller.enqueue(encoder.encode(formatted));
            }
          }
          controller.close();
        } catch (streamError) {
          console.error("Streaming error:", streamError);
          controller.error(streamError);
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Error in API route:", error);

    // Return error in a format that useChat can handle
    const errorMessage = `0:"Sorry, I encountered an error: ${
      error instanceof Error ? error.message : "Unknown error"
    }"\n`;

    return new Response(errorMessage, {
      status: 200, // Return 200 so useChat doesn't throw
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  }
}
