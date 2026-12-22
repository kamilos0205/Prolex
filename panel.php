<?php
declare(strict_types=1);
// Wymaga PHP 8.2+. Katalog z danymi musi leżeć poza DocumentRoot.
ini_set('display_errors','0');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, no-store');
header('Cross-Origin-Resource-Policy: same-origin');
header('Content-Type: application/json; charset=utf-8');
umask(0077);
function reply($data, int $status=200): never {
    http_response_code($status);
    echo json_encode($data,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
    exit;
}
function fail(string $msg,int $status=400): never {reply(['error'=>$msg],$status);}
set_exception_handler(function(Throwable $e){error_log('PLX: '.$e->getMessage());fail('Błąd serwera. Sprawdź zapis w prywatnym katalogu i dziennik PHP.',500);});
$root=realpath($_SERVER['DOCUMENT_ROOT']);
if(!$root || dirname($root)===$root)fail('Brak prywatnego katalogu.',503);
$dir=dirname($root).'/plx-private';
if(is_link($dir))fail('Sprawdź położenie katalogu danych.',503);
function readFileData($key,$default=[]) {
    global $dir;
    $path="$dir/$key.json";
    if(!is_file($path))return $default;
    return json_decode(file_get_contents($path),true,64,JSON_THROW_ON_ERROR);
}
function storeFile($key,$data): void {
    global $dir;
    $tmp="$dir/".bin2hex(random_bytes(12)).'.tmp';
    $raw=json_encode($data,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
    if(file_put_contents($tmp,$raw)!==strlen($raw)||!rename($tmp,"$dir/$key.json")) {
        @unlink($tmp); fail('Nie udało się zapisać danych. Sprawdź wolne miejsce.',500);
    }
}
$empty=['version'=>0,'live'=>[],'draft'=>[],'events'=>[]];
if(isset($_GET['page'])){
    $page=$_GET['page'];
    $live=readFileData('content',$empty)['live'];
    foreach($live as $k=>$v){
        if(str_starts_with($k,'p:')){
            if($page==='home')unset($live[$k]);
            elseif(!empty($v['hidden'])||!empty($v['deleted']))$live[$k]=['deleted'=>true];
            elseif($page==='book')$live[$k]=array_intersect_key($v,array_flip(['nazwa','codes','scan']));
        }elseif(str_starts_with($k,'scan:')&&$page!=='book')unset($live[$k]);
    }
    header('Content-Type: application/javascript; charset=utf-8');
    echo 'window.PLX_LIVE=JSON.parse('.json_encode(json_encode((object)$live,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE),JSON_HEX_TAG|JSON_UNESCAPED_UNICODE).');';
    exit;
}
$secure=isset($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off';
$local=in_array($_SERVER['REMOTE_ADDR'],['::1','127.0.0.1'],true)&&in_array(parse_url('http://'.$_SERVER['HTTP_HOST'],PHP_URL_HOST),['localhost','127.0.0.1','[::1]'],true);
if(!$secure&&!$local)fail('Panel wymaga HTTPS.',403);
// Tylko lokalny podgląd z pliku. Bez sesji i bez dostępu do danych.
if($local && $_SERVER['REQUEST_METHOD']==='GET' && isset($_GET['previewCheck'])){
    if(($_SERVER['HTTP_ORIGIN']??'')==='null')header('Access-Control-Allow-Origin: null');
    reply(['preview'=>'plx-local']);
}
session_name('PLXAdmin');
ini_set('session.use_strict_mode','1');
session_set_cookie_params(['path'=>'/','secure'=>$secure,'httponly'=>true,'samesite'=>'Strict']);
function auth($users) {
    $id=$_SESSION['id']??'';
    return isset($users[$id]) && ($_SESSION['stamp']??'')===$users[$id]['stamp'] && ($_SESSION['last']??0)>time()-3600 ? $id : '';
}
if(isset($_GET['media'])){
    $f=$_GET['media'];
    if(!preg_match('/^[a-f0-9]{32}\.(jpg|png|webp|mp4)$/D',$f,$ext)||!is_file("$dir/$f"))fail('Brak pliku.',404);
    $media=readFileData('media');
    if(empty($media[$f]['public'])){
        if(!session_start()||!auth(readFileData('users')))fail('Brak dostępu.',403);session_write_close();
    }
    $size=filesize("$dir/$f");$start=0;$end=$size-1;
    if(isset($_SERVER['HTTP_RANGE'])&&preg_match('/^bytes=(\d+)-(\d*)$/D',$_SERVER['HTTP_RANGE'],$m)){
        $start=(int)$m[1];if($m[2]!=='')$end=min($end,(int)$m[2]);
        if($start>$end)fail('Zakres poza plikiem',416);
        http_response_code(206);header("Content-Range: bytes $start-$end/$size");
    }
    if(!empty($media[$f]['public']))header('Cache-Control: public, max-age=86400');
    header('Accept-Ranges: bytes');
    header('Content-Type: '.['jpg'=>'image/jpeg','png'=>'image/png','webp'=>'image/webp','mp4'=>'video/mp4'][$ext[1]]);
    header('Content-Length: '.($end-$start+1));
    $fp=fopen("$dir/$f",'rb');fseek($fp,$start);
    while(!feof($fp)&&ftell($fp)<=$end&&!connection_aborted())echo fread($fp,min(262144,$end-ftell($fp)+1));
    exit;
}
if($_SERVER['REQUEST_METHOD']!=='POST'||($_SERVER['HTTP_X_PLX']??'')!=='panel'||($_SERVER['HTTP_SEC_FETCH_SITE']??'same-origin')!=='same-origin')fail('Brak dostępu.',403);
if(!is_dir($dir)&&!@mkdir($dir,0700)&&!is_dir($dir))fail('Utwórz folder plx-private obok publicznego folderu domeny i nadaj PHP prawo zapisu.',503);
$lock=fopen("$dir/write.lock",'c');
if(!$lock||!flock($lock,LOCK_EX))fail('Nie można zablokować pliku.',503);
if(!session_start())fail('Serwer nie może zapisać sesji PHP. Sprawdź session.save_path.',503);
$users=readFileData('users');
$me=auth($users);
$b=isset($_GET['upload'])?['action'=>'upload']:json_decode(file_get_contents('php://input'),true);
$action=$b['action']??'';
$_SESSION['csrf']??=bin2hex(random_bytes(24));
if(!$users&&!file_exists("$dir/aktywacja.txt")){
    $code=bin2hex(random_bytes(20));
    if(file_put_contents("$dir/aktywacja.txt",$code)!==strlen($code))fail('Brak prawa zapisu w plx-private.',503);
}
if($action!=='state'&&!hash_equals($_SESSION['csrf'],$_SERVER['HTTP_X_CSRF']??''))fail('Odśwież panel i zaloguj się ponownie.',403);
function credentials($b){
    $id=strtolower(trim($b['login']??''));$pass=$b['password']??'';
    if(str_contains($id,'@')){
        if(!filter_var($id,FILTER_VALIDATE_EMAIL)||str_contains($id,':'))fail('Sprawdź adres e-mail lub użyj nazwy użytkownika.');
    }elseif(!preg_match('/^[a-z][a-z0-9._-]{2,49}$/D',$id)){
        fail('Podaj e-mail lub nazwę użytkownika (3–50 znaków). Nazwę zacznij literą A–Z. Możesz też użyć cyfr, kropki, myślnika i podkreślenia.');
    }
    if(strlen($pass)>72)fail('Hasło jest za długie. Skróć je do 72 bajtów. Polskie litery zajmują po 2 bajty.');
    if(preg_match_all('/./us',$pass)<12)fail('Hasło musi mieć co najmniej 12 znaków.');
    return [$id,['hash'=>password_hash($pass,PASSWORD_DEFAULT),'role'=>($b['role']??'')==='admin'?'admin':'editor','stamp'=>bin2hex(random_bytes(12))]];
}
if($action==='login'){
    $ip=hash('sha256',$_SERVER['REMOTE_ADDR']);
    $tries=array_filter(readFileData('limits'),fn($a)=>$a[0]>time()-900);
    if(($tries[$ip][1]??0)>=8)fail('Spróbuj ponownie za 15 minut.',429);
    $id=strtolower(trim($b['login']??''));
    if(!$users&&hash_equals(trim(file_get_contents("$dir/aktywacja.txt")),(string)($b['token']??''))&&strlen($b['token']??'')===40){
        [$id,$u]=credentials($b);$u['role']='admin';$users[$id]=$u;storeFile('users',$users);unlink("$dir/aktywacja.txt");
    }elseif(!isset($users[$id])||!password_verify($b['password']??'',$users[$id]['hash'])){
        $tries[$ip]=[$tries[$ip][0]??time(),($tries[$ip][1]??0)+1];storeFile('limits',$tries);
        fail('Sprawdź login, hasło lub kod aktywacyjny.',401);
    }
    unset($tries[$ip]);storeFile('limits',$tries);
    session_regenerate_id(true);$me=$id;$_SESSION=['id'=>$me,'stamp'=>$users[$me]['stamp'],'csrf'=>bin2hex(random_bytes(24))];
}
if($action==='logout'){$_SESSION=[];session_destroy();reply(['ok'=>true]);}
if(!$me){
    if($action==='state')reply(['setup'=>!$users,'csrf'=>$_SESSION['csrf']]);
    fail('Sesja wygasła. Zaloguj się ponownie.',401);
}
$_SESSION['last']=time();
$admin=$users[$me]['role']==='admin';
if(!$admin&&!in_array($action,['state','login','save','upload','password'],true))fail('Wymagane konto administratora.',403);
$c=readFileData('content',$empty);
$media=readFileData('media');
if($action==='upload'){
    $file=$_FILES['file']??null;
    if(!$file||$file['error']!==UPLOAD_ERR_OK)fail('Błąd przesyłania. Sprawdź limity PHP upload_max_filesize i post_max_size.');
    $ext=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp','video/mp4'=>'mp4'][(new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name'])]??'';
    if(!$ext||$file['size']>($ext==='mp4'?100:12)*1048576)fail('Dozwolone są JPG, PNG i WebP do 12 MB oraz MP4 do 100 MB.');
    if($ext!=='mp4'){
        $size=@getimagesize($file['tmp_name']);
        if(!$size||$size[0]*$size[1]>40000000)fail('Nieprawidłowy lub zbyt duży obraz.');
    }
    $f=bin2hex(random_bytes(16)).'.'.$ext;
    if(!move_uploaded_file($file['tmp_name'],"$dir/$f"))fail('Błąd zapisu załącznika.');
    $media[$f]=['name'=>$file['name'],'size'=>$file['size'],'public'=>false];
    storeFile('media',$media);reply(['file'=>$f,'info'=>$media[$f]]);
}
if(in_array($action,['account','password','remove'],true)){
    if(!password_verify($b['current']??'',$users[$me]['hash']))fail('Błędne hasło administratora.');
    $id=strtolower(trim($b['login']??''));
    if($action==='password'){
        $b['login']=$me;$b['role']=$users[$me]['role'];[, $u]=credentials($b);
        $users[$me]=$u;$_SESSION['stamp']=$u['stamp'];
    }elseif($id===$me)fail('Nie możesz usunąć ani zmienić własnej roli.');
    elseif($action==='remove')unset($users[$id]);
    else{[$id,$u]=credentials($b);$users[$id]=$u;}
    storeFile('users',$users);
}
if(in_array($action,['save','discard','publish','restore','deleteMedia'],true)){
    if(($b['version']??-1)!==$c['version'])fail('Ktoś zmienił dane. Odśwież panel, zanim zapiszesz kolejną zmianę.',409);
    if($action==='deleteMedia'){
        $f=$b['file'];
        if(!isset($media[$f])||$media[$f]['public']||str_contains(json_encode($c),$f))fail('Możesz usunąć tylko niewykorzystane, niepublikowane pliki.');
        unlink("$dir/$f");unset($media[$f]);storeFile('media',$media);
    }elseif($action==='save'){
        if(empty($b['changes'])||!is_array($b['changes']))fail('Pusty formularz.');
        foreach($b['changes'] as $key=>$v){
            if(!preg_match('/^(p:[a-zA-Z0-9_-]+|scan:[0-9]{1,3}|groups|news|home|contact|settings)$/D',$key)||!is_array($v))fail('Nieprawidłowa zmiana.');
            $strings=fn($s)=>is_array($s)&&array_is_list($s)&&count(array_filter($s,'is_string'))===count($s);
            $plain=fn($s)=>is_array($s)&&count(array_filter($s,'is_string'))===count($s);
            if($key==='groups'){
                if(!$v||!array_is_list($v))fail('Brak działów.');
                $ids=[];$subs=[];
                foreach($v as $group){
                    if(!is_int($group['id']??null)||isset($ids[$group['id']])||!is_string($group['label']??null)||!$strings($group['podkategorie']??null))fail('Nieprawidłowy dział.');
                    $ids[$group['id']]=true;
                    foreach($group['podkategorie'] as $sub){
                        if(!preg_match('/^([1-9][0-9]*)\. .+/u',$sub,$match)||isset($subs[$match[1]]))fail('Sprawdź numerację podkategorii.');
                        $subs[$match[1]]=true;
                    }
                }
            }elseif($key==='news'||$key==='contact'){
                $list=$key==='news'?$v:($v['people']??[]);
                if(!is_array($list)||!array_is_list($list))fail('Błąd listy.');
                foreach($list as $entry)if(!$plain($entry))fail('Sprawdź wpisy.');
                if($key==='contact'&&(!$plain(array_diff_key($v,['people'=>true]))||!filter_var($v['email']??'',FILTER_VALIDATE_EMAIL)))fail('Sprawdź dane kontaktowe.');
            }elseif(!str_starts_with($key,'p:')&&!$plain($v))fail('Sprawdź pola formularza.');
            if(str_starts_with($key,'p:')&&empty($v['deleted'])){
                foreach(['badges','legenda','opisLista','tabelaNaglowki','codes'] as $field)if(!$strings($v[$field]??null))fail('Błąd pola produktu.');
                foreach(['nazwa','wariantyTekst','photo'] as $field)if(!is_string($v[$field]??null))fail('Błąd danych produktu.');
                foreach(['dzial','podkategoria','scan'] as $field)if(!is_int($v[$field]??null))fail('Nieprawidłowa kategoria lub skan.');
                if($v['scan']<0||$v['scan']>490||empty($v['nazwa'])||empty($v['tabelaNaglowki'])||empty($v['tabelaWiersze'])||!is_array($v['tabelaWiersze'])||!array_is_list($v['tabelaWiersze'])||empty($v['opisLista']))fail('Uzupełnij produkt.');
                foreach($v['tabelaWiersze'] as $row)if(!$strings($row)||count($row)!==count($v['tabelaNaglowki']))fail('Nierówna tabela.');
                if(!empty($v['photo'])&&!isset($media[$v['photo']]))fail('Brak zdjęcia w bibliotece.');
                if(!is_string($v['source']??'')||!is_string($v['until']??''))fail('Sprawdź dane zdjęcia i datę.');
            }
            if($v===($c['live'][$key]??null))unset($c['draft'][$key]);else $c['draft'][$key]=$v;
        }
    }elseif($action==='discard')$c['draft']=[];
    elseif($action==='restore'){
        $v=(int)$b['revision'];
        if(!in_array($v,array_column($c['events'],'id'),true))fail('Brak wersji.');
        $old=readFileData("v$v",null);
        if(!is_array($old))fail('Brak kopii.');
        $c['draft']=array_diff_key($old,$c['live']);
        foreach($c['live'] as $k=>$val)if(($old[$k]??null)!==$val)$c['draft'][$k]=$old[$k]??null;
    }else{
        if(!$c['draft'])fail('Brak zmian do publikacji.');
        storeFile('v'.$c['version'],$c['live']);
        array_unshift($c['events'],['id'=>$c['version'],'at'=>gmdate('c'),'by'=>$me,'count'=>count($c['draft'])]);
        if(count($c['events'])>20)$drop=array_pop($c['events']);
        foreach($c['draft'] as $key=>$v){if($v===null)unset($c['live'][$key]);else $c['live'][$key]=$v;}
        $c['draft']=[];
        $json=json_encode($c['live']);
        foreach($media as $f=>$meta)if(str_contains($json,$f))$media[$f]['public']=true;
        storeFile('media',$media);
    }
    $c['version']++;
    $c['last']=['at'=>gmdate('c'),'by'=>$me];
    storeFile('content',$c);
    if(isset($drop))@unlink($dir.'/v'.$drop['id'].'.json');
}
reply($c+['csrf'=>$_SESSION['csrf'],'me'=>$me,'admin'=>$admin,'accounts'=>$admin?array_map(fn($u)=>$u['role'],$users):[],'media'=>$media,'limit'=>ini_get('upload_max_filesize').' / '.ini_get('post_max_size')]);
