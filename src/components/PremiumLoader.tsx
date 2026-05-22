"use client";

import { useEffect, useState } from "react";

export default function PremiumLoader() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] w-full animate-in fade-in duration-300">
      <div className="relative w-80 h-80 flex items-center justify-center">
        {/* Deep Field Glow - Stronger colors for better contrast */}
        <div className="absolute inset-[-120px] bg-indigo-600/20 rounded-full blur-[140px] animate-[pulse_4s_ease-in-out_infinite]" />
        <div className="absolute inset-[-60px] bg-purple-600/20 rounded-full blur-[100px] animate-[pulse_3s_ease-in-out_infinite_0.5s]" />
        
        {/* The Moire Spiral Layer - Thicker and more visible lines */}
        <div className="absolute inset-0 animate-[spin_12s_linear_infinite]">
          <svg viewBox="0 0 100 100" className="w-full h-full opacity-60 mix-blend-screen">
            <defs>
              <linearGradient id="spiralGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="50%" stopColor="#ec4899" />
                <stop offset="100%" stopColor="#fbbf24" />
              </linearGradient>
            </defs>
            {[...Array(24)].map((_, i) => (
              <circle
                key={i}
                cx="50"
                cy="50"
                r={i * 2}
                fill="none"
                stroke="url(#spiralGrad)"
                strokeWidth="0.8" 
                strokeDasharray={`${i * 0.6} ${i * 0.3}`}
                className="animate-[spin_var(--speed)_linear_infinite]"
                style={{ "--speed": `${2.5 + i * 0.15}s` } as any}
              />
            ))}
          </svg>
        </div>

        {/* Counter-Rotating Sacred Geometry - More distinct and brighter */}
        <div className="absolute inset-4 animate-[spin_20s_linear_infinite_reverse] opacity-50">
          <svg viewBox="0 0 100 100" className="w-full h-full stroke-indigo-400 fill-none stroke-[0.8]">
            <path d="M50 5 L95 27.5 L95 72.5 L50 95 L5 72.5 L5 27.5 Z" />
            <path d="M50 5 L50 95 M5 27.5 L95 72.5 M5 72.5 L95 27.5" />
            <circle cx="50" cy="50" r="45" />
            <circle cx="50" cy="50" r="22.5" />
            <path d="M50 5 L5 27.5 L5 72.5 L50 95 L95 72.5 L95 27.5 Z" className="opacity-40" />
          </svg>
        </div>

        {/* The Breathing Rings - Sharp white/indigo lines */}
        <div className="absolute inset-8 rounded-full border-[3px] border-white/20 animate-[pulse_2s_ease-in-out_infinite]" />
        <div className="absolute inset-12 rounded-full border-[2px] border-indigo-400/30 animate-[pulse_2.5s_ease-in-out_infinite_0.2s]" />
        <div className="absolute inset-18 rounded-full border-[2px] border-white/40 animate-[pulse_3s_ease-in-out_infinite_0.4s]" />

        {/* The Chromatic Aberration Core - High intensity */}
        <div className="relative w-36 h-36 flex items-center justify-center">
          {/* Shifting Edge 1 - Stronger RED */}
          <div className="absolute inset-0 rounded-[3.2rem] border-[4px] border-rose-600/70 blur-[3px] animate-[wiggle_0.4s_ease-in-out_infinite]" />
          {/* Shifting Edge 2 - Stronger CYAN */}
          <div className="absolute inset-0 rounded-[3.2rem] border-[4px] border-cyan-500/70 blur-[3px] animate-[wiggle_0.4s_ease-in-out_infinite_0.2s]" />
          
          <div className="relative w-full h-full bg-slate-950 rounded-[3.2rem] border-2 border-white/30 shadow-[0_0_100px_rgba(79,70,229,0.7)] overflow-hidden flex items-center justify-center">
             {/* Infinite Tunnel Effect - More defined borders */}
             <div className="absolute inset-0 flex items-center justify-center">
                {[...Array(6)].map((_, i) => (
                  <div 
                    key={i}
                    className="absolute border-2 border-indigo-500/60 rounded-3xl animate-[tunnel_3s_linear_infinite]"
                    style={{ animationDelay: `${i * 0.5}s`, width: '100%', height: '100%' }}
                  />
                ))}
             </div>
             
             {/* The Singular White Orb - Extreme glow */}
             <div className="relative w-12 h-12 bg-white rounded-2xl shadow-[0_0_50px_white] animate-[spin_4s_linear_infinite]">
                <div className="absolute inset-1.5 bg-slate-950 rounded-xl" />
                <div className="absolute inset-4 bg-white rounded-lg animate-pulse" />
             </div>
          </div>
        </div>

        {/* Orbiting Quantum Particles - Larger and brighter */}
        {[...Array(12)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2.5 h-2.5 rounded-full blur-[0.5px]"
            style={{
              background: `hsl(${(i * 360) / 12}, 100%, 75%)`,
              boxShadow: `0 0 30px hsl(${(i * 360) / 12}, 100%, 75%)`,
              transform: `rotate(${i * 30}deg) translate(170px)`,
              animation: `quantumOrbit ${3 + (i % 3) * 0.5}s cubic-bezier(0.4, 0, 0.2, 1) infinite`,
              animationDelay: `${i * 0.15}s`,
            }}
          />
        ))}
      </div>

      <style jsx>{`
        @keyframes tunnel {
          0% { transform: scale(0); opacity: 0; border-width: 15px; }
          50% { opacity: 1; border-width: 6px; }
          100% { transform: scale(2.5); opacity: 0; border-width: 1px; }
        }
        @keyframes quantumOrbit {
          0%, 100% { transform: rotate(inherit) translate(170px) scale(1); filter: hue-rotate(0deg); }
          50% { transform: rotate(inherit) translate(220px) scale(2.8); filter: hue-rotate(180deg); }
        }
        @keyframes wiggle {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          25% { transform: translate(-4px, 4px) rotate(2deg); }
          75% { transform: translate(4px, -4px) rotate(-2deg); }
        }
      `}</style>
    </div>
  );
}
