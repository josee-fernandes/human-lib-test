import Human from '@vladmandic/human'
import { useEffect, useRef, useState } from 'react'

export const App: React.FC = () => {
	const videoRef = useRef<HTMLVideoElement>(null)
	const canvasRef = useRef<HTMLCanvasElement>(null)
	const humanRef = useRef<Human | null>(null)
	const [isProcessing, setIsProcessing] = useState(false)

	useEffect(() => {
		const video = videoRef.current
		let stream: MediaStream | null = null

		const startWebcamAsync = async () => {
			try {
				const mediaStream = await navigator.mediaDevices.getUserMedia({
					video: { width: 640, height: 480 },
				})

				stream = mediaStream

				if (video) {
					video.srcObject = mediaStream
					await video.play()
				}
			} catch (error) {
				console.error('Erro ao acessar a webcam:', error)
			}
		}

		startWebcamAsync()

		return () => {
			if (stream) {
				stream.getTracks().forEach((track) => {
					track.stop()
				})
			}
		}
	}, [])

	useEffect(() => {
		const video = videoRef.current
		const canvas = canvasRef.current

		if (!video || !canvas) return

		let isRunning = true

		const processVideo = async () => {
			const human = new Human({
				modelBasePath: 'https://cdn.jsdelivr.net/npm/@vladmandic/human/models/',
				backend: 'webgl',
				face: {
					enabled: true,
					mesh: { enabled: false },
					iris: { enabled: false },
					emotion: { enabled: false },
					description: { enabled: false },
				},
				body: {
					enabled: true,
				},
				hand: {
					enabled: true,
				},
				object: { enabled: false },
				gesture: { enabled: false },
			})

			await human.warmup()

			humanRef.current = human

			setIsProcessing(true)

			const ctx = canvas.getContext('2d')
			if (!ctx) return

			canvas.width = video.videoWidth || 640
			canvas.height = video.videoHeight || 480

			const detect = async () => {
				if (!isRunning || !video || !canvas || !ctx) return

				const result = await human.detect(video)

				ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

				if (result.face && result.face.length > 0) {
					for (const face of result.face) {
						ctx.strokeStyle = '#00ff00'
						ctx.lineWidth = 2
						ctx.strokeRect(face.box[0], face.box[1], face.box[2], face.box[3])
					}
				}

				if (result.body && result.body.length > 0) {
					for (const body of result.body) {
						ctx.strokeStyle = '#ff0000'
						ctx.lineWidth = 2
						ctx.strokeRect(body.box[0], body.box[1], body.box[2], body.box[3])
					}
				}

				if (result.hand && result.hand.length > 0) {
					for (const hand of result.hand) {
						ctx.strokeStyle = '#0000ff'
						ctx.lineWidth = 2
						ctx.strokeRect(hand.box[0], hand.box[1], hand.box[2], hand.box[3])
					}
				}

				if (isRunning) {
					requestAnimationFrame(detect)
				}
			}

			detect()
		}

		const handleLoadedMetadata = () => {
			processVideo()
		}

		if (video.readyState >= 2) {
			processVideo()
		} else {
			video.addEventListener('loadedmetadata', handleLoadedMetadata)
		}

		return () => {
			isRunning = false
			video.removeEventListener('loadedmetadata', handleLoadedMetadata)
		}
	}, [])

	return (
		<div className="relative w-screen h-screen">
			<video
				ref={videoRef}
				autoPlay
				playsInline
				muted
				className="absolute top-0 left-0 w-full h-full object-cover hidden"
			/>
			<canvas ref={canvasRef} className="absolute top-0 left-0 w-full h-full object-cover" />
			{isProcessing && (
				<div
					style={{
						position: 'absolute',
						top: 10,
						left: 10,
						background: 'rgba(0, 0, 0, 0.7)',
						color: 'white',
						padding: '10px',
						borderRadius: '5px',
					}}
				>
					Processando...
				</div>
			)}
		</div>
	)
}

App.displayName = 'App'
