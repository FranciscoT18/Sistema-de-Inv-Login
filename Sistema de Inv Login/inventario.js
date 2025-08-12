// ---------- helpers ----------
function normalizeName(name) {
  if (!name) return "";
  // quitar acentos, pasar a minúsculas, quitar caracteres no alfanuméricos (excepto espacios y ñ), colapsar espacios
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\sñ]/g, '')
    .replace(/\s+/g, ' ');
}

function singularForms(name) {
  // devuelve un array de posibles "claves" (forma normalizada / singularizada) para intentar emparejar
  const forms = new Set();
  const n = normalizeName(name);
  if (!n) return [];
  forms.add(n);

  // heurísticas simples para singularizar plurales en español
  if (n.endsWith('ces')) {
    // luces -> luz
    forms.add(n.slice(0, -3) + 'z');
  }
  if (n.endsWith('es')) {
    // papeles -> papel  OR casas? -> casa (se intentará también quitar 's')
    forms.add(n.slice(0, -2));
    forms.add(n.slice(0, -1)); // por si era vocal+s
  }
  if (n.endsWith('s')) {
    forms.add(n.slice(0, -1));
  }

  // mantener también la forma original (por si no corresponde quitar nada)
  forms.add(n);
  return Array.from(forms);
}

function capitalizeWords(s) {
  return s.split(' ').map(w => w ? w.charAt(0).toUpperCase() + w.slice(1) : '').join(' ');
}

// Recupera inventario desde localStorage, normaliza y añade 'key' si falta
function getInventory() {
  let inventario = JSON.parse(localStorage.getItem('inventario')) || [];

  inventario = inventario.map(item => {
    // item puede venir como { nombre, cantidad } de versiones previas
    const rawName = item.nombre || '';
    const qty = parseInt(item.cantidad) || 0;
    const key = item.key || singularForms(rawName)[0] || normalizeName(rawName);
    const display = capitalizeWords(key);
    return { nombre: display, key, cantidad: qty };
  });

  // Guardar la versión normalizada (migración automática)
  localStorage.setItem('inventario', JSON.stringify(inventario));
  return inventario;
}

// Guarda inventario en localStorage (ya en formato correcto)
function saveInventory(inventario) {
  localStorage.setItem('inventario', JSON.stringify(inventario));
}

// ---------- CRUD y UI ----------
function agregarProducto() {
  const nombreRaw = document.getElementById("producto").value.trim();
  const cantidadRaw = document.getElementById("cantidad").value.trim();

  if (nombreRaw === "" || cantidadRaw === "") {
    alert("Completa nombre y cantidad.");
    return;
  }

  const cantidad = parseInt(cantidadRaw);
  if (isNaN(cantidad) || cantidad <= 0) {
    alert("Ingrese una cantidad válida (entero positivo).");
    return;
  }

  // obtener inventario normalizado
  const inventario = getInventory();

  // generar claves candidatas para el nombre ingresado
  const candidates = singularForms(nombreRaw);

  // buscar si existe un producto con alguna de esas claves
  let index = inventario.findIndex(item => candidates.includes(item.key));

  if (index !== -1) {
    // sumar cantidad si ya existe
    inventario[index].cantidad += cantidad;
  } else {
    // crear nueva entrada con key basada en la primera forma
    const key = candidates[0];
    inventario.push({ nombre: capitalizeWords(key), key, cantidad });
  }

  saveInventory(inventario);

  // limpiar y actualizar UI
  document.getElementById("producto").value = "";
  document.getElementById("cantidad").value = "";
  mostrarInventario();
}

function mostrarInventario() {
  const inventario = getInventory();
  const tabla = document.getElementById("tablaInventario");
  tabla.innerHTML = "";

  inventario.forEach((item, index) => {
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${item.nombre}</td>
      <td><input type="number" id="cantidad-${index}" value="${item.cantidad}" min="1" step="1" style="width:80px;"></td>
      <td>
        <button onclick="guardarCambios(${index})">Guardar</button>
        <button onclick="eliminarProducto(${index})" style="background-color:#dc3545;color:white;">Eliminar</button>
      </td>
    `;
    tabla.appendChild(fila);
  });
}

function guardarCambios(index) {
  const inventario = getInventory();
  const nuevaCantidad = parseInt(document.getElementById(`cantidad-${index}`).value);

  if (isNaN(nuevaCantidad) || nuevaCantidad <= 0) {
    alert("Ingrese una cantidad válida (entero positivo). Si desea eliminar el producto, use el botón Eliminar.");
    // volver a mostrar la cantidad anterior en la UI para evitar confusión
    mostrarInventario();
    return;
  }

  inventario[index].cantidad = nuevaCantidad;
  saveInventory(inventario);
  mostrarInventario();
}

function eliminarProducto(index) {
  let inventario = getInventory();
  if (!confirm(`Eliminar ${inventario[index].nombre}?`)) return;
  inventario.splice(index, 1);
  saveInventory(inventario);
  mostrarInventario();
}

window.onload = mostrarInventario;
