import base64
import sys

def encode_vault_v2(password):
    """
    LOGIQUE DE PRODUCTION OFFICIELLE - M-CODER V2
    Génère un code Vault identique à l'application Inventaire Pro.
    """
    try:
        # 1. INVERSION (Reverse)
        reversed_pwd = password[::-1]
        
        # 2. SHIFT +2 (Décalage Unicode)
        shifted = "".join(chr(ord(c) + 2) for c in reversed_pwd)
        
        # 3. AJOUT DU PRÉFIXE V2
        prefixed = f"V2-{shifted}"
        
        # 4. BASE64 (UTF-8)
        encoded_bytes = prefixed.encode('utf-8')
        return base64.b64encode(encoded_bytes).decode('utf-8')
    except Exception as e:
        return f"❌ Erreur encodage : {str(e)}"

def decode_vault_v2(vault_code):
    """
    LOGIQUE DE PRODUCTION OFFICIELLE - M-CODER V2
    Décode un code Vault pour retrouver le mot de passe original.
    """
    try:
        # 1. GESTION DU PADDING BASE64
        missing_padding = len(vault_code) % 4
        if missing_padding:
            vault_code += '=' * (4 - missing_padding)
            
        # 2. BASE64 DECODE (UTF-8)
        decoded_bytes = base64.b64decode(vault_code)
        decoded_str = decoded_bytes.decode('utf-8')
        
        # 3. VÉRIFICATION DU PRÉFIXE
        if not decoded_str.startswith('V2-'):
            return "❌ Erreur : Format de code invalide (Préfixe V2- manquant)."
        
        content = decoded_str[3:]
        
        # 4. SHIFT -2 (Décalage Unicode inverse)
        original_order = "".join(chr(ord(c) - 2) for c in content)
        
        # 5. REVERSE (Inversion finale)
        return original_order[::-1]
        
    except Exception as e:
        return f"❌ Erreur de décodage : {str(e)}"

if __name__ == "__main__":
    print("\n" + "="*65)
    print("      🔐  INVENTAIRE PRO - MASTER M-CODER V2 (OFFICIEL)      ")
    print("="*65)
    print("\n💡 Note : Ce script contient la logique EXACTE de production.")
    
    while True:
        try:
            print("\n" + "-"*55)
            print("1. DÉCODER un code Vault")
            print("2. ENCODER un mot de passe")
            print("q. QUITTER")
            
            choix = input("\n👉 Votre choix : ").strip().lower()
            
            if choix == 'q':
                print("\n👋 Fermeture. Au revoir Chef !")
                break
                
            if choix == '1':
                code = input("🔑 Entrez le CODE VAULT : ").strip()
                if code:
                    print(f"\n✅ MOT DE PASSE TROUVÉ : {decode_vault_v2(code)}")
            elif choix == '2':
                mdp = input("📝 Entrez le MOT DE PASSE à encoder : ").strip()
                if mdp:
                    print(f"\n✅ CODE VAULT GÉNÉRÉ : {encode_vault_v2(mdp)}")
            else:
                print("⚠️ Choix invalide.")
                
        except KeyboardInterrupt:
            break
        except Exception as e:
            print(f"⚠️ Une erreur est survenue : {e}")

    input("\nAppuyez sur ENTRÉE pour fermer la fenêtre...")