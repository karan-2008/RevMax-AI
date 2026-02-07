# Deploying RevMax AI to Vercel

This guide outlines the steps to deploy the RevMax AI application (Frontend) to Vercel.

## Prerequisites

1.  **GitHub Account**: You need a GitHub account to host your code.
2.  **Vercel Account**: Sign up at [vercel.com](https://vercel.com) using your GitHub account.
3.  **Supabase Project**: Ensure your Supabase project is active and you have the URL and Anon Key.
4.  **Qwen API Key**: Ensure you have your Qwen API key (if using the AI Agent features).

## Step 1: Push Code to GitHub

If you haven't already, push your code to a GitHub repository.

1.  Initialize Git (if not done):
    ```bash
    git init
    ```
2.  Add files:
    ```bash
    git add .
    ```
3.  Commit changes:
    ```bash
    git commit -m "Ready for deployment"
    ```
4.  Create a new repository on GitHub.
5.  Link and push:
    ```bash
    git remote add origin https://github.com/YOUR_USERNAME/revmax-ai.git
    git branch -M main
    git push -u origin main
    ```

## Step 2: Deploy on Vercel

1.  Log in to your [Vercel Dashboard](https://vercel.com/dashboard).
2.  Click **"Add New..."** -> **"Project"**.
3.  Import your `revmax-ai` repository from GitHub.
4.  **Configure Project**:
    *   **Framework Preset**: **Vite**.
    *   **Root Directory**: `./` (default)
    *   **Build Command**: `npm run build` (default)
    *   **Output Directory**: `dist` (default)
    *   **Install Command**: `npm install` (default)

## Step 3: Environment Variables

**CRITICAL:** You must add your environment variables in Vercel for the app to work.

Expand the **"Environment Variables"** section in the deployment configuration and add the following:

| Key | Value | Description |
| :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | `https://your-project-id.supabase.co` | Your Supabase Project URL |
| `VITE_SUPABASE_ANON_KEY` | `your-anon-key` | Your Supabase Anon/Public Key |
| `VITE_QWEN_API_KEY` | `your-qwen-api-key` | Qwen API Key for AI Agent |

*Note: You can find these values in your local `.env` file.*

## Step 4: Deploy

1.  Click **"Deploy"**.
2.  Wait for the build to complete. Vercel will install dependencies, build the project, and deploy `dist` folder.
3.  Once finished, you will get a production URL (e.g., `https://revmax-ai.vercel.app`).

## Troubleshooting

-   **Routing Issues**: If refreshing a page gives a 404 error, ensure `vercel.json` is present in the root directory with the rewrite rules (we included this file for you).
-   **API Errors**: Verify your Environment Variables in Vercel Project Settings match exactly what is in your `.env` file.
-   **Build Errors**: Check the "Build Logs" in Vercel. Common issues include TypeScript errors (run `npm run build` locally to check).
