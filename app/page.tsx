import Image from "next/image";
import Navbar from "./components/Navbar";
import Link from "next/link";
import { getServerSession } from "next-auth/next";
import { authOptions } from "./api/auth/options"; 

export default async function Home() {
  // Get the user session
  const session = await getServerSession(authOptions);
  const isAuthenticated = !!session;

  return (
    <main>
      <Navbar />
      <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center p-5">
        <div className="text-center max-w-3xl">
          <h1 className="text-5xl font-bold mb-6">Welcome to 73Sec</h1>
          <p className="text-xl mb-8">
            Your comprehensive security platform for all your digital needs.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/dashboard"
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition"
            >
              Go to Dashboard
            </Link>
            {!isAuthenticated && (
              <Link
                href="/auth/signin"
                className="px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-md transition"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}