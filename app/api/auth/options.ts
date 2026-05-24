import GoogleProvider from "next-auth/providers/google"
import getMongoClientPromise from "@/lib/mongodb"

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
                const mongoClient = await getMongoClientPromise()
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
                    const mongoClient = await getMongoClientPromise()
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