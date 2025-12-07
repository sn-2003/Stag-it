export const runtime = "nodejs"; // Force Node.js runtime

export async function GET() {
  const { exec } = require("child_process");

  return new Promise((resolve) => {
    exec("npx prisma db push", (error, stdout, stderr) => {
      if (error) {
        resolve(
          new Response(JSON.stringify({ error: stderr }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          })
        );
      } else {
        resolve(
          new Response(JSON.stringify({ output: stdout }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          })
        );
      }
    });
  });
}
