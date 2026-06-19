import { useEffect, useRef } from 'react';

export default function TacticalRadar({ entities }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    let animationFrameId;
    let time = 0;

    const draw = () => {
      // Clear with dark transparent for trail effect
      ctx.fillStyle = 'rgba(10, 10, 15, 0.4)';
      ctx.fillRect(0, 0, width, height);

      // Draw grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      
      const gridSpacing = 20;
      const centerOffsetX = (time * 0.2) % gridSpacing;
      const centerOffsetY = (time * 0.2) % gridSpacing;

      ctx.beginPath();
      for (let x = 0; x <= width; x += gridSpacing) {
        ctx.moveTo(x - centerOffsetX, 0);
        ctx.lineTo(x - centerOffsetX, height);
      }
      for (let y = 0; y <= height; y += gridSpacing) {
        ctx.moveTo(0, y - centerOffsetY);
        ctx.lineTo(width, y - centerOffsetY);
      }
      ctx.stroke();

      // Draw radar sweep
      const sweepAngle = (time * 0.02) % (Math.PI * 2);
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(sweepAngle);
      
      const sweepGrad = ctx.createConicGradient(0, 0, 0);
      sweepGrad.addColorStop(0, 'rgba(138, 43, 226, 0.2)');
      sweepGrad.addColorStop(0.1, 'transparent');
      sweepGrad.addColorStop(1, 'transparent');
      
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, width, 0, Math.PI * 2);
      ctx.fillStyle = sweepGrad;
      ctx.fill();
      ctx.restore();

      // Draw crosshairs
      ctx.strokeStyle = 'rgba(138, 43, 226, 0.3)';
      ctx.beginPath();
      ctx.moveTo(width / 2, 0);
      ctx.lineTo(width / 2, height);
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      // Draw concentric rings
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, width * 0.25, 0, Math.PI * 2);
      ctx.arc(width / 2, height / 2, width * 0.45, 0, Math.PI * 2);
      ctx.stroke();

      // Draw entities
      entities.forEach(entity => {
        // Assume coordinates are -100 to 100 relative to center
        const ex = width / 2 + (entity.x / 100) * (width / 2);
        const ey = height / 2 + (entity.y / 100) * (height / 2);
        
        ctx.beginPath();
        ctx.arc(ex, ey, 4, 0, Math.PI * 2);
        
        if (entity.type === 'player') {
          ctx.fillStyle = '#4ade80'; // Greenish for friendly
          ctx.shadowColor = '#4ade80';
        } else {
          ctx.fillStyle = '#ef4444'; // Red for enemy
          ctx.shadowColor = '#ef4444';
        }
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0; // Reset
        
        // Label
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '10px JetBrains Mono';
        ctx.fillText(entity.id.substring(0, 4), ex + 8, ey + 4);
      });

      time++;
      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(animationFrameId);
  }, [entities]);

  return (
    <div className="relative w-full aspect-square bg-black/40 rounded-lg overflow-hidden border border-white/5">
      <div className="absolute top-2 left-2 text-[10px] text-accent-400 font-mono z-10 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-accent-500 animate-pulse"></span>
        TACTICAL_RADAR_ONLINE
      </div>
      <canvas 
        ref={canvasRef} 
        width={400} 
        height={400} 
        className="w-full h-full object-cover"
      />
    </div>
  );
}
