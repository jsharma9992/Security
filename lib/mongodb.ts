import { MongoClient } from 'mongodb'
//Get-Service -Name MongoDB  to start the mongodb

const uri = process.env.MONGO_URI || process.env.MONGODB_URI
const options = {}

let client: MongoClient
let clientPromise: Promise<MongoClient> | undefined

export function getMongoClientPromise(): Promise<MongoClient> {
    if (!uri) {
        throw new Error('Please set MONGO_URI (or MONGODB_URI) in your environment variables')
    }

    if (process.env.NODE_ENV === 'development') {
        const globalWithMongo = global as typeof globalThis & {
            _mongoClientPromise?: Promise<MongoClient>
        }

        if (!globalWithMongo._mongoClientPromise) {
            client = new MongoClient(uri, options)
            globalWithMongo._mongoClientPromise = client.connect()
        }

        return globalWithMongo._mongoClientPromise
    }

    if (!clientPromise) {
        client = new MongoClient(uri, options)
        clientPromise = client.connect()
    }

    return clientPromise
}

export default getMongoClientPromise