
CREATE DATABASE banco
    WITH 
    OWNER = postgres
    ENCODING = 'UTF8'
    LC_COLLATE = 'en_US.UTF-8'
    LC_CTYPE = 'en_US.UTF-8'
    TABLESPACE = pg_default
    CONNECTION LIMIT = -1;
    
--TABLAS:

\c banco;

-- Tabla Persona
CREATE TABLE Persona (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    genero CHAR(1) CHECK (genero IN ('M', 'F')),
    edad INTEGER CHECK (edad >= 0),
    identificacion VARCHAR(20) UNIQUE NOT NULL,
    direccion TEXT,
    telefono VARCHAR(15),
    estado BOOLEAN DEFAULT TRUE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla Cliente
CREATE TABLE Cliente (
    clienteId SERIAL PRIMARY KEY,
    id_persona INTEGER UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    estado BOOLEAN DEFAULT TRUE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_persona) REFERENCES Persona(id) ON DELETE CASCADE
);

-- Tabla Cuenta
CREATE TABLE Cuenta (
    numero_cuenta VARCHAR(20) PRIMARY KEY,
    cliente_id INTEGER NOT NULL,
    tipo_cuenta VARCHAR(10) CHECK (tipo_cuenta IN ('ahorros', 'corriente')),
    saldo_inicial DECIMAL(15,2) DEFAULT 0.00,
    saldo_actual DECIMAL(15,2) DEFAULT 0.00,
    estado BOOLEAN DEFAULT TRUE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cliente_id) REFERENCES Cliente(clienteId) ON DELETE CASCADE
);

-- Tabla Movimiento
CREATE TABLE Movimiento (
    id SERIAL PRIMARY KEY,
    numero_cuenta VARCHAR(20) NOT NULL,
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    tipo_movimiento VARCHAR(20) CHECK (tipo_movimiento IN ('debito', 'credito')),
    valor DECIMAL(15,2) NOT NULL CHECK (valor > 0),
    saldo DECIMAL(15,2) NOT NULL,
    estado BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (numero_cuenta) REFERENCES Cuenta(numero_cuenta) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX idx_cliente_persona ON Cliente(id_persona);
CREATE INDEX idx_cuenta_cliente ON Cuenta(cliente_id);
CREATE INDEX idx_movimiento_cuenta ON Movimiento(numero_cuenta);
CREATE INDEX idx_movimiento_fecha ON Movimiento(fecha);


CREATE USER bancotest WITH 
    PASSWORD 'my-test-pass.00'
    NOSUPERUSER
    CREATEDB
    NOCREATEROLE
    LOGIN;

 
GRANT CONNECT ON DATABASE banco TO bancotest;

 
GRANT USAGE ON SCHEMA public TO bancotest;

 
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO bancotest;

 
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO bancotest;
 
ALTER DEFAULT PRIVILEGES IN SCHEMA public 
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO bancotest;

ALTER DEFAULT PRIVILEGES IN SCHEMA public 
GRANT USAGE, SELECT ON SEQUENCES TO bancotest;
