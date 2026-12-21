package com.waorodrigues.visitasc;

import android.os.Bundle;

import androidx.activity.EdgeToEdge;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(FloatingTimerPlugin.class);
        registerPlugin(TimerMirrorServerPlugin.class);
        // EdgeToEdge pode criar a DecorView antes de BridgeActivity trocar o
        // tema. Aplica o tema sem barra de título agora para que a janela já
        // nasça sem a faixa nativa com o nome do aplicativo.
        setTheme(R.style.AppTheme_NoActionBar);
        // Android 15+ (SDK 35): exibição de ponta a ponta pelo caminho oficial,
        // sem as APIs antigas de cor das barras. Em versões anteriores a própria
        // biblioteca aplica o equivalente compatível.
        EdgeToEdge.enable(this);
        super.onCreate(savedInstanceState);

        // BridgeActivity troca o tema de abertura pelo tema definitivo. Limpa
        // também o drawable da Window explicitamente: em alguns aparelhos ele
        // permanecia em cache e reaparecia por instantes quando o teclado
        // redimensionava o WebView ou ao selecionar texto no editor.
        getWindow().setBackgroundDrawableResource(R.color.appWindowBackground);
    }
}
