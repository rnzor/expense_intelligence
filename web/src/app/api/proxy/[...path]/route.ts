import { NextRequest, NextResponse } from 'next/server'
import axios from 'axios'

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> }
) {
    const { path } = await params
    const searchParams = request.nextUrl.searchParams
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://api:8000'
    const endpoint = `${apiUrl}/${path.join('/')}${searchParams.toString() ? '?' + searchParams.toString() : ''}`

    try {
        const response = await axios.get(endpoint, {
            responseType: 'stream'
        })

        return new NextResponse(response.data, {
            status: response.status,
            headers: {
                'Content-Type': response.headers['content-type'] || 'application/json',
                'Content-Disposition': response.headers['content-disposition'] || ''
            }
        })
    } catch (error: unknown) {
        if (axios.isAxiosError(error)) {
            return NextResponse.json(
                { error: error.message },
                { status: error.response?.status || 500 }
            )
        }
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> }
) {
    const { path } = await params
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://api:8000'
    const endpoint = `${apiUrl}/${path.join('/')}`

    try {
        const formData = await request.formData()
        const response = await axios.post(endpoint, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        })
        return NextResponse.json(response.data)
    } catch (error: unknown) {
        if (axios.isAxiosError(error)) {
            return NextResponse.json(
                { error: error.message },
                { status: error.response?.status || 500 }
            )
        }
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> }
) {
    const { path } = await params
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://api:8000'
    const endpoint = `${apiUrl}/${path.join('/')}`

    try {
        const response = await axios.delete(endpoint)
        return NextResponse.json(response.data)
    } catch (error: unknown) {
        if (axios.isAxiosError(error)) {
            return NextResponse.json(
                { error: error.message },
                { status: error.response?.status || 500 }
            )
        }
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
