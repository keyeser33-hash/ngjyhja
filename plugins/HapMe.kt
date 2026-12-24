package __PAKETA__

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import android.util.Log

/**
 * A book that another app opens with Ngjyhja or sends to it (rule 123). Written into the project by plugins/hap-me.js.
 *
 * React Native hands an address to JavaScript only from a VIEW intent, and never the name of the file. So the intent becomes one address of our
 * own, `ngjyhja://hap-me?uri=…&emri=…`, before React Native sees it. JavaScript copies the file and adds the book (src/kontrata/mberritja.ts).
 */
internal object HapMe {
  private const val SKEMA = "ngjyhja"
  private const val VENDI = "hap-me"
  private const val EMRI_MAKS = 300

  /** Before `super.onCreate`: what this start of the activity is really about. A start repeated by the phone has no file any more. */
  fun neNisje(a: Activity, eRihapur: Boolean) {
    val i = a.intent ?: return
    val ngaTeFundit = i.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0
    a.intent = perktheje(a, i, eRihapur || ngaTeFundit)
  }

  /** Never throws: an intent that cannot be read opens the app as its icon does. */
  fun perktheje(c: Context, i: Intent, eVjeter: Boolean = false): Intent {
    try {
      val skedari = when (i.action) {
        Intent.ACTION_VIEW -> i.data
        Intent.ACTION_SEND -> iDerguar(i)
        else -> return i
      }
      if (skedari == null) return i
      // Our own address, coming from outside: only this object may write it, or a page could choose what the app opens.
      if (SKEMA.equals(skedari.scheme, ignoreCase = true)) return ngaIkona(c)
      if (skedari.scheme != "content") return i
      if (eVjeter) return ngaIkona(c)
      val lidhja = Uri.Builder().scheme(SKEMA).authority(VENDI).appendQueryParameter("uri", skedari.toString())
      emri(c, skedari)?.let { lidhja.appendQueryParameter("emri", it.take(EMRI_MAKS)) }
      return Intent(Intent.ACTION_VIEW, lidhja.build(), c, MainActivity::class.java)
    } catch (e: Exception) {
      Log.w("Ngjyhja", "Skedari nga aplikacioni tjetër nuk u lexua", e)
      return ngaIkona(c)
    }
  }

  private fun ngaIkona(c: Context) = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setClass(c, MainActivity::class.java)

  @Suppress("DEPRECATION")
  private fun iDerguar(i: Intent): Uri? =
    i.getParcelableExtra<Uri>(Intent.EXTRA_STREAM) ?: i.clipData?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.uri

  /** The name the other app shows for the file. Only for a title: the copy never takes it as a path. */
  private fun emri(c: Context, u: Uri): String? = try {
    c.contentResolver.query(u, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
      val kolona = it.getColumnIndex(OpenableColumns.DISPLAY_NAME) // some apps answer with their own columns, whatever was asked for
      if (kolona >= 0 && it.moveToFirst()) it.getString(kolona) else null
    }
  } catch (e: Exception) {
    null
  }
}
