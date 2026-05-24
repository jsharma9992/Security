import GoogleProvider from "next-auth/providers/google"
import { MongoClient } from "mongodb"

let client: MongoClient
let clientPromise: Promise<MongoClient>

if (!process.env.MONGO_URI) {
    clientPromise = Promise.reject(new Error("Please add your Mongo URI to .env file"))
} else {
    client = new MongoClient(process.env.MONGO_URI)
    clientPromise = client.connect()
}

export const authOptions = {
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!
        }),
    ],
    callbacks: {
        async signIn({ user, account, profile }: any) {
            try {
                const mongoClient = await clientPromise
                const db = mongoClient.db()
                const usersCollection = db.collection("users")
                
                const existingUser = await usersCollection.findOne({ email: user.email })
                
                if (!existingUser) {
                    await usersCollection.insertOne({
                        name: user.name,
                        email: user.email,
                        image: user.image,
                        createdAt: new Date(),
                    })
                    console.log("New user created:", user.email)
                } else {
                    console.log("User logged in:", user.email)
                }
                
                return true
            } catch (error) {
                console.error("MongoDB Error:", error)
                return false
            }
        },
        async session({ session, token }: any) {
            if (session.user) {
                try {
                    const mongoClient = await clientPromise
                    const db = mongoClient.db()
                    const usersCollection = db.collection("users")
                    
                    const dbUser = await usersCollection.findOne({ email: session.user.email })
                    
                    if (dbUser) {
                        session.user.id = dbUser._id.toString()
                    }
                } catch (error) {
                    console.error("Session callback error:", error)
                }
            }
            return session
        }
    },
    pages: {
        signIn: '/auth/signin',
    },
    session: {
        strategy: "jwt" as const,
    },
    secret: process.env.NEXTAUTH_SECRET || "RandomSecret547wt",
}