"use client"
import { useEffect, useState } from "react"
import Image from "next/image"
import Home from "./home/page"

const messages = [
  "initializing modules",
  "syncing devices",
  "almost set"
]

export default function Landing() {
  const [count, setCount] = useState(0)
  const [intervalTime, setIntervalTime] = useState(100)
  const [messageIndex, setMessageIndex] = useState(0)

  useEffect(()=> {
    

    const msgInterval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % messages.length)
    }, 800)

    return () => clearInterval(msgInterval) 
  },[])

  const incrementVal = (currCount: number): number => {
    if (currCount < 20) return 4.5
    if (currCount < 40) return 3
    if (currCount < 60) return 5
    if (currCount < 75) return 9
    if (currCount < 90) return 7
    return 3
  }

  useEffect(() => {
    const interval = setInterval(() => {
      setCount(prev => {
        if (prev >= 100) return 100

        const increment = incrementVal(prev)
        const newCount = Math.min(prev + increment, 100)

        
        if (newCount < 20) setIntervalTime(100)
        else if (newCount < 50) setIntervalTime(92)
        else if (newCount < 75) setIntervalTime(82)
        else setIntervalTime(75)

        return newCount
      })
    }, intervalTime)

    return () => clearInterval(interval)
  }, [intervalTime])
  if (count >= 100) return <Home />


return (
  <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#090b10] p-4 sm:p-8">
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(75,92,140,0.12),transparent_38%)]" />
    <div className="relative aspect-[16/10] w-full max-w-[1200px] overflow-hidden rounded-sm border border-white/10 bg-[#05070c] shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
      <Image
        src="/homectrl-spec.png"
        alt="Homectrl controller system specification"
        fill
        priority
        sizes="(max-width: 1200px) 100vw, 1200px"
        className="object-contain"
      />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#090b10]/70 to-transparent" />
      <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 sm:bottom-7 sm:left-7 sm:right-7">
        <div>
          <p className="text-[10px] uppercase tracking-[0.28em] text-white/50">
            model 2.0
          </p>
          <h1 className="mt-1 text-xl font-medium tracking-tight text-white sm:text-3xl">
            homectrl
          </h1>
        </div>
        <div className="text-right">
          <p className="text-sm tabular-nums text-white/80">{Math.round(count)}%</p>
          <p className="mt-1 text-xs text-white/40">{messages[messageIndex]}</p>
        </div>
      </div>
    </div>
  </main>
)
}