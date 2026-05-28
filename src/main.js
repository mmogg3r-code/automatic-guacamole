import * as THREE from 'three';

// Scene setup
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

// Mouse tracking
let mouseX = 0;
let mouseY = 0;
let targetX = 0;
let targetY = 0;

const windowHalfX = window.innerWidth / 2;
const windowHalfY = window.innerHeight / 2;

document.addEventListener('mousemove', (event) => {
  mouseX = (event.clientX - windowHalfX) * 0.001;
  mouseY = (event.clientY - windowHalfY) * 0.001;
});

// Create gradient particle system
const particlesGeometry = new THREE.BufferGeometry();
const particleCount = 2000;

const positions = new Float32Array(particleCount * 3);
const colors = new Float32Array(particleCount * 3);
const sizes = new Float32Array(particleCount);
const velocities = new Float32Array(particleCount * 3);

const color1 = new THREE.Color('#667eea');
const color2 = new THREE.Color('#764ba2');
const color3 = new THREE.Color('#f093fb');

for (let i = 0; i < particleCount; i++) {
  const i3 = i * 3;
  
  // Position particles in a spherical distribution with some randomness
  const radius = 15 + Math.random() * 10;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  
  positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
  positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
  positions[i3 + 2] = radius * Math.cos(phi);
  
  // Assign colors based on position
  const mixFactor = (positions[i3 + 1] + 15) / 30;
  const color = color1.clone().lerp(color2, mixFactor).lerp(color3, Math.random() * 0.3);
  
  colors[i3] = color.r;
  colors[i3 + 1] = color.g;
  colors[i3 + 2] = color.b;
  
  // Random sizes
  sizes[i] = Math.random() * 2 + 0.5;
  
  // Initial velocities for subtle animation
  velocities[i3] = (Math.random() - 0.5) * 0.01;
  velocities[i3 + 1] = (Math.random() - 0.5) * 0.01;
  velocities[i3 + 2] = (Math.random() - 0.5) * 0.01;
}

particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
particlesGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

// Custom shader material for particles
const particlesMaterial = new THREE.ShaderMaterial({
  vertexShader: `
    attribute float size;
    attribute vec3 color;
    varying vec3 vColor;
    uniform float time;
    uniform vec2 mouse;
    
    void main() {
      vColor = color;
      vec3 pos = position;
      
      // Add subtle wave motion
      float wave = sin(time * 0.5 + pos.x * 0.2) * 0.5;
      pos.y += wave;
      
      // Mouse interaction
      float dist = distance(pos.xy, mouse * 20.0);
      float influence = max(0.0, 1.0 - dist / 10.0);
      pos.z += influence * 2.0;
      
      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = size * (300.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    
    void main() {
      float dist = length(gl_PointCoord - vec2(0.5));
      if (dist > 0.5) discard;
      
      float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
      gl_FragColor = vec4(vColor, alpha * 0.8);
    }
  `,
  uniforms: {
    time: { value: 0 },
    mouse: { value: new THREE.Vector2(0, 0) }
  },
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  vertexColors: true
});

const particleSystem = new THREE.Points(particlesGeometry, particlesMaterial);
scene.add(particleSystem);

// Create connecting lines between nearby particles
const linesMaterial = new THREE.LineBasicMaterial({
  color: 0x667eea,
  transparent: true,
  opacity: 0.15,
  blending: THREE.AdditiveBlending
});

const linesGeometry = new THREE.BufferGeometry();
const maxLines = 1000;
const linePositions = new Float32Array(maxLines * 6);
linesGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
const lines = new THREE.LineSegments(linesGeometry, linesMaterial);
scene.add(lines);

// Add floating geometric shapes
const shapes = [];
const shapeGeometries = [
  new THREE.IcosahedronGeometry(1, 0),
  new THREE.OctahedronGeometry(1, 0),
  new THREE.TetrahedronGeometry(1, 0)
];

for (let i = 0; i < 8; i++) {
  const geometry = shapeGeometries[Math.floor(Math.random() * shapeGeometries.length)];
  const material = new THREE.MeshBasicMaterial({
    color: i % 2 === 0 ? 0x667eea : 0x764ba2,
    wireframe: true,
    transparent: true,
    opacity: 0.3
  });
  
  const mesh = new THREE.Mesh(geometry, material);
  
  // Random position on a sphere
  const radius = 20 + Math.random() * 10;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  
  mesh.position.x = radius * Math.sin(phi) * Math.cos(theta);
  mesh.position.y = radius * Math.sin(phi) * Math.sin(theta);
  mesh.position.z = radius * Math.cos(phi);
  
  mesh.rotation.x = Math.random() * Math.PI;
  mesh.rotation.y = Math.random() * Math.PI;
  
  mesh.userData = {
    rotationSpeed: {
      x: (Math.random() - 0.5) * 0.005,
      y: (Math.random() - 0.5) * 0.005
    },
    orbitSpeed: (Math.random() - 0.5) * 0.002,
    orbitRadius: radius,
    orbitTheta: theta,
    orbitPhi: phi
  };
  
  shapes.push(mesh);
  scene.add(mesh);
}

// Camera position
camera.position.z = 30;

// Animation loop
const clock = new THREE.Clock();

function updateLines(positions) {
  let lineIndex = 0;
  const maxDistance = 3.5;
  
  for (let i = 0; i < particleCount && lineIndex < maxLines; i++) {
    for (let j = i + 1; j < particleCount && lineIndex < maxLines; j++) {
      const dx = positions[i * 3] - positions[j * 3];
      const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
      const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      
      if (dist < maxDistance) {
        const opacity = (1 - dist / maxDistance) * 0.15;
        linesMaterial.opacity = opacity;
        
        linePositions[lineIndex * 6] = positions[i * 3];
        linePositions[lineIndex * 6 + 1] = positions[i * 3 + 1];
        linePositions[lineIndex * 6 + 2] = positions[i * 3 + 2];
        linePositions[lineIndex * 6 + 3] = positions[j * 3];
        linePositions[lineIndex * 6 + 4] = positions[j * 3 + 1];
        linePositions[lineIndex * 6 + 5] = positions[j * 3 + 2];
        lineIndex++;
      }
    }
  }
  
  lines.geometry.setDrawRange(0, lineIndex * 2);
  lines.geometry.attributes.position.needsUpdate = true;
}

function animate() {
  requestAnimationFrame(animate);
  
  const elapsedTime = clock.getElapsedTime();
  const delta = clock.getDelta();
  
  // Update shader uniforms
  particlesMaterial.uniforms.time.value = elapsedTime;
  particlesMaterial.uniforms.mouse.value.x += (mouseX - particlesMaterial.uniforms.mouse.value.x) * 0.05;
  particlesMaterial.uniforms.mouse.value.y += (-mouseY - particlesMaterial.uniforms.mouse.value.y) * 0.05;
  
  // Rotate entire particle system slowly
  particleSystem.rotation.y = elapsedTime * 0.05;
  particleSystem.rotation.x = Math.sin(elapsedTime * 0.1) * 0.1;
  
  // Update particle positions with velocity
  const positions = particlesGeometry.attributes.position.array;
  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    positions[i3] += velocities[i3];
    positions[i3 + 1] += velocities[i3 + 1];
    positions[i3 + 2] += velocities[i3 + 2];
    
    // Keep particles within bounds
    const radius = Math.sqrt(
      positions[i3] * positions[i3] +
      positions[i3 + 1] * positions[i3 + 1] +
      positions[i3 + 2] * positions[i3 + 2]
    );
    
    if (radius > 25) {
      const scale = 25 / radius;
      positions[i3] *= scale;
      positions[i3 + 1] *= scale;
      positions[i3 + 2] *= scale;
      velocities[i3] *= -0.5;
      velocities[i3 + 1] *= -0.5;
      velocities[i3 + 2] *= -0.5;
    }
  }
  particlesGeometry.attributes.position.needsUpdate = true;
  
  // Update lines
  updateLines(positions);
  
  // Animate shapes
  shapes.forEach((shape) => {
    shape.rotation.x += shape.userData.rotationSpeed.x;
    shape.rotation.y += shape.userData.rotationSpeed.y;
    
    // Slow orbit
    shape.userData.orbitTheta += shape.userData.orbitSpeed;
    shape.position.x = shape.userData.orbitRadius * Math.sin(shape.userData.orbitPhi) * Math.cos(shape.userData.orbitTheta);
    shape.position.y = shape.userData.orbitRadius * Math.sin(shape.userData.orbitPhi) * Math.sin(shape.userData.orbitTheta);
    shape.position.z = shape.userData.orbitRadius * Math.cos(shape.userData.orbitPhi);
  });
  
  // Smooth camera movement based on mouse
  targetX = mouseX * 5;
  targetY = mouseY * 5;
  camera.position.x += (targetX - camera.position.x) * 0.02;
  camera.position.y += (-targetY - camera.position.y) * 0.02;
  camera.lookAt(scene.position);
  
  renderer.render(scene, camera);
}

animate();

// Handle window resize
window.addEventListener('resize', () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// UI Interactions
window.addNewNote = function() {
  const sidebar = document.querySelector('.sidebar');
  const noteItems = document.querySelectorAll('.note-item');
  
  const newNote = document.createElement('div');
  newNote.className = 'note-item';
  newNote.innerHTML = `
    <div class="note-title">Untitled Note</div>
    <div class="note-preview">Click to start writing...</div>
  `;
  
  newNote.addEventListener('click', () => {
    noteItems.forEach(item => item.classList.remove('active'));
    newNote.classList.add('active');
    document.getElementById('note-title').textContent = 'Untitled Note';
    document.getElementById('note-content').innerHTML = '<p>Start writing your note here...</p>';
  });
  
  sidebar.insertBefore(newNote, document.querySelector('.add-note-btn'));
};

window.sendMessage = function() {
  const input = document.getElementById('chat-input');
  const message = input.value.trim();
  
  if (message) {
    const contentBody = document.getElementById('note-content');
    const newMessage = document.createElement('p');
    newMessage.style.cssText = 'background: rgba(102, 126, 234, 0.1); padding: 1rem; border-radius: 8px; margin-top: 1rem; border-left: 3px solid #667eea;';
    newMessage.textContent = '💬 ' + message;
    contentBody.appendChild(newMessage);
    contentBody.scrollTop = contentBody.scrollHeight;
    input.value = '';
  }
};

// Add click handlers to existing notes
document.querySelectorAll('.note-item').forEach(item => {
  item.addEventListener('click', () => {
    document.querySelectorAll('.note-item').forEach(i => i.classList.remove('active'));
    item.classList.add('active');
    
    const title = item.querySelector('.note-title').textContent;
    document.getElementById('note-title').textContent = title;
  });
});

// Enter key to send message
document.getElementById('chat-input').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    sendMessage();
  }
});
