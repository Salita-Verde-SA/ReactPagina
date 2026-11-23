import { usePrefiereMenosMovimiento } from '../../hooks/usePrefiereMenosMovimiento'

const DIGITOS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

/**
 * Valor que rueda como un odómetro: cada dígito es una columna 0-9 que se desplaza al nuevo valor; los separadores y
 * el signo no se animan. El valor final formateado es siempre el texto accesible (los dígitos animados son
 * decorativos). Con `prefers-reduced-motion` el valor cambia sin transición.
 */
function Odometro({ valor }) {
  const reducido = usePrefiereMenosMovimiento()
  const texto = String(valor ?? '')
  const caracteres = [...texto]
  return (
    <span className="ui-odometro">
      <span className="solo-lectores">{texto}</span>
      <span className="ui-odometro__digitos" aria-hidden="true">
        {caracteres.map((caracter, i) => {
          // La clave cuenta desde la derecha: al pasar de $9.000 a $18.000 las columnas existentes se reutilizan
          const clave = caracteres.length - i
          if (!/^\d$/.test(caracter)) {
            return (
              <span key={clave} className="ui-odometro__fijo">
                {caracter}
              </span>
            )
          }
          return (
            <span key={clave} className="ui-odometro__ventana">
              <span
                className="ui-odometro__columna"
                data-digito={caracter}
                style={{ transform: `translateY(-${caracter}em)`, ...(reducido ? { transition: 'none' } : {}) }}
              >
                {DIGITOS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          )
        })}
      </span>
    </span>
  )
}

export default Odometro
