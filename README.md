# Notebook LM - Sleek AI Notebook Web App

A beautiful, modern notebook interface inspired by Google's Notebook LM, featuring an interactive Three.js particle system background.

## Features

- **Stunning 3D Particle Visualization**: 2000+ gradient particles with custom shaders that react to mouse movement
- **Glassmorphism UI Design**: Modern frosted glass effect panels with smooth transitions
- **Interactive Background**: Particles connect with dynamic lines when close, floating geometric shapes orbit in the background
- **Note Management**: Create, view, and organize notes with a clean sidebar interface
- **Chat Input**: Send messages that appear in the note content area
- **Responsive Design**: Adapts to different screen sizes

## Tech Stack

- **Three.js**: 3D graphics and particle system
- **Vite**: Fast build tool and dev server
- **Custom Shaders**: GLSL vertex and fragment shaders for particle effects
- **Modern CSS**: Backdrop filters, gradients, and animations

## Getting Started

### Prerequisites

- Node.js (v16 or higher recommended)
- npm

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Usage

Once the development server is running (typically at `http://localhost:5173`):

1. **Navigate Notes**: Click on any note in the sidebar to view its content
2. **Create New Note**: Click the "+ New Note" button at the bottom of the sidebar
3. **Send Messages**: Type in the chat input at the bottom and press Enter or click Send
4. **Interact with Background**: Move your mouse to see the particles react and connect

## Visual Effects

- **Particle System**: 2000 particles with purple/pink gradient colors
- **Dynamic Connections**: Lines appear between nearby particles
- **Floating Shapes**: Wireframe icosahedrons, octahedrons, and tetrahedrons orbit in the background
- **Mouse Interaction**: Particles are attracted to mouse position
- **Smooth Camera**: Camera follows mouse movement with interpolation

## Customization

### Colors

Edit the color values in `src/main.js`:

```javascript
const color1 = new THREE.Color('#667eea');  // Primary purple
const color2 = new THREE.Color('#764ba2');  // Secondary purple
const color3 = new THREE.Color('#f093fb');  // Pink accent
```

### Particle Count

Adjust the number of particles:

```javascript
const particleCount = 2000;  // Increase for more density, decrease for performance
```

### UI Styling

Modify the CSS in `index.html` to change the appearance of panels, buttons, and text.

## File Structure

```
/workspace
├── index.html          # Main HTML file with embedded CSS
├── package.json        # Project dependencies and scripts
├── vite.config.js      # Vite configuration
├── src/
│   └── main.js         # Three.js scene and application logic
├── public/             # Static assets (if needed)
└── README.md           # This file
```

## Performance Tips

- Reduce `particleCount` for better performance on lower-end devices
- The app uses `Math.min(window.devicePixelRatio, 2)` to limit pixel ratio on high-DPI displays
- Line connections are limited to 1000 max for performance

## Browser Support

Works best in modern browsers with WebGL support:
- Chrome (recommended)
- Firefox
- Safari
- Edge

## License

ISC
