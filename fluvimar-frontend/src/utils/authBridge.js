// Ponte entre o interceptor do axios (fora da árvore React) e o AuthContext.
// Permite que uma resposta 401 força o logout mesmo sem acesso direto ao contexto.
const authBridge = {
  forceLogout: null,
}

export default authBridge
